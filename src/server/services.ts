import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { GeminiProvider } from "./ai";
import { env } from "./config";
import { HttpError } from "./http";
import type {
  FocusArea,
  FocusAreaRepository,
  FocusStatus,
  GrowthProvider,
  Review,
  ReviewInput,
  ReviewRepository,
  User,
  UserRepository,
} from "./interfaces";
import { SupabaseFocusAreaRepository, SupabaseReviewRepository, SupabaseUserRepository } from "./repositories";

export interface GrowthOutcome {
  status: "ready" | "insufficient" | "failed";
  focusAreas: FocusArea[];
}

export interface TeamMemberStatus {
  employee: User;
  review: Review | null;
}

const digest = (value: string) => createHash("sha256").update(value).digest();

async function requireTeamMember(users: UserRepository, managerId: string, employeeId: string): Promise<User> {
  const employee = await users.findById(employeeId);
  if (!employee || employee.role !== "employee" || employee.managerId !== managerId) {
    throw new HttpError(404, "Employee not found");
  }
  return employee;
}

export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly demoPassword: string,
  ) { }

  async login(username: string, password: string): Promise<User> {
    const user = await this.users.findByUsername(username);
    const passwordMatches = timingSafeEqual(digest(password), digest(this.demoPassword));
    if (!user) {
      console.warn(`[Auth] Login failed: user "${username}" not found`);
      throw new HttpError(401, "Invalid username or password");
    }
    if (!passwordMatches) {
      console.warn(`[Auth] Login failed: wrong password for "${username}"`);
      throw new HttpError(401, "Invalid username or password");
    }
    return user;
  }
}

export class GrowthCoachService {
  constructor(
    private readonly users: UserRepository,
    private readonly reviews: ReviewRepository,
    private readonly focusAreas: FocusAreaRepository,
    private readonly provider: GrowthProvider,
  ) { }

  // Never throws: a failed AI call must not break review submission.
  async generateFor(employeeId: string): Promise<GrowthOutcome> {
    try {
      const history = await this.reviews.findByEmployee(employeeId);
      const latest = history[0];
      if (!latest) return { status: "insufficient", focusAreas: [] };

      const drafts = await this.provider.suggest(history);
      const focusAreas = await this.focusAreas.replaceForReview(latest.id, drafts);
      return { status: drafts.length > 0 ? "ready" : "insufficient", focusAreas };
    } catch (error) {
      console.error("Growth plan generation failed:", error);
      return { status: "failed", focusAreas: [] };
    }
  }

  async regenerateForTeamMember(managerId: string, employeeId: string): Promise<GrowthOutcome> {
    await requireTeamMember(this.users, managerId, employeeId);
    return this.generateFor(employeeId);
  }

  async latestPlan(employeeId: string): Promise<FocusArea[]> {
    const [latest] = await this.reviews.findByEmployee(employeeId);
    return latest ? this.focusAreas.findByReview(latest.id) : [];
  }

  async setStatus(employeeId: string, focusAreaId: string, status: FocusStatus): Promise<void> {
    const [area, reviews] = await Promise.all([
      this.focusAreas.findById(focusAreaId),
      this.reviews.findByEmployee(employeeId),
    ]);
    if (!area || !reviews.some((review) => review.id === area.reviewId)) {
      throw new HttpError(404, "Focus area not found");
    }
    await this.focusAreas.updateStatus(focusAreaId, status);
  }
}

export class ReviewService {
  constructor(
    private readonly users: UserRepository,
    private readonly reviews: ReviewRepository,
    private readonly planner: Pick<GrowthCoachService, "generateFor">,
  ) { }

  async submit(managerId: string, input: ReviewInput): Promise<{ review: Review; plan: GrowthOutcome }> {
    await requireTeamMember(this.users, managerId, input.employeeId);

    const history = await this.reviews.findByEmployee(input.employeeId);
    if (history.some((review) => review.reviewMonth === input.reviewMonth)) {
      throw new HttpError(409, "This employee already has a review for that month");
    }

    const review = await this.reviews.create({ ...input, managerId });
    return { review, plan: await this.planner.generateFor(input.employeeId) };
  }

  async teamStatus(managerId: string, reviewMonth: string): Promise<TeamMemberStatus[]> {
    const [team, reviewed] = await Promise.all([
      this.users.findTeam(managerId),
      this.reviews.findByMonth(managerId, reviewMonth),
    ]);
    return team.map((employee) => ({
      employee,
      review: reviewed.find((review) => review.employeeId === employee.id) ?? null,
    }));
  }

  async teamMemberHistory(managerId: string, employeeId: string): Promise<{ employee: User; reviews: Review[] }> {
    const employee = await requireTeamMember(this.users, managerId, employeeId);
    return { employee, reviews: await this.reviews.findByEmployee(employeeId) };
  }

  history(employeeId: string): Promise<Review[]> {
    return this.reviews.findByEmployee(employeeId);
  }
}

// Composition root: the only place that knows about Supabase and Gemini.
const users = new SupabaseUserRepository();
const reviews = new SupabaseReviewRepository();
const focusAreas = new SupabaseFocusAreaRepository();

export const authService = new AuthService(users, env.DEMO_PASSWORD);
export const growthCoachService = new GrowthCoachService(
  users,
  reviews,
  focusAreas,
  new GeminiProvider(env.GEMINI_API_KEY, env.GEMINI_MODEL),
);
export const reviewService = new ReviewService(users, reviews, growthCoachService);