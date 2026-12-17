import "server-only";
import { database } from "./config";
import type {
  FocusArea,
  FocusAreaDraft,
  FocusAreaRepository,
  FocusStatus,
  NewReview,
  Review,
  ReviewRepository,
  User,
  UserRepository,
} from "./interfaces";

// PostgREST aliases (`alias:column`) map snake_case columns to the camelCase interfaces.
const USER_COLUMNS = "id, name, username, role, managerId:manager_id";
const REVIEW_COLUMNS =
  "id, employeeId:employee_id, managerId:manager_id, reviewMonth:review_month, outputQuality:output_quality, attendance, teamwork, comment, createdAt:created_at";
const FOCUS_COLUMNS = "id, reviewId:review_id, title, action, evidence, status";

interface Result<T> {
  data: T;
  error: { message: string } | null;
}

function unwrap<T>({ data, error }: Result<T>): T {
  if (error) {
    console.error("[Supabase] Query failed:", {
      message: error.message,
      code: (error as { code?: string }).code,
      details: (error as { details?: string }).details,
      hint: (error as { hint?: string }).hint,
    });
    throw new Error(error.message);
  }
  return data;
}

function unwrapList<T>(result: Result<T[] | null>): T[] {
  return unwrap(result) ?? [];
}

export class SupabaseUserRepository implements UserRepository {
  async findById(id: string): Promise<User | null> {
    return unwrap(await database.from("users").select(USER_COLUMNS).eq("id", id).maybeSingle());
  }

  async findByUsername(username: string): Promise<User | null> {
    return unwrap(await database.from("users").select(USER_COLUMNS).eq("username", username).maybeSingle());
  }

  async findTeam(managerId: string): Promise<User[]> {
    return unwrapList(await database.from("users").select(USER_COLUMNS).eq("manager_id", managerId).order("name"));
  }
}

export class SupabaseReviewRepository implements ReviewRepository {
  async create(review: NewReview): Promise<Review> {
    const row = {
      employee_id: review.employeeId,
      manager_id: review.managerId,
      review_month: review.reviewMonth,
      output_quality: review.outputQuality,
      attendance: review.attendance,
      teamwork: review.teamwork,
      comment: review.comment,
    };
    const created = unwrap(
      await database.from("reviews").insert(row).select(REVIEW_COLUMNS).single(),
    );
    if (!created) {
      throw new Error("Failed to create review: no row returned.");
    }
    return created;
  }

  async findByEmployee(employeeId: string): Promise<Review[]> {
    return unwrapList(
      await database
        .from("reviews")
        .select(REVIEW_COLUMNS)
        .eq("employee_id", employeeId)
        .order("review_month", { ascending: false }),
    );
  }

  async findByMonth(managerId: string, reviewMonth: string): Promise<Review[]> {
    return unwrapList(
      await database.from("reviews").select(REVIEW_COLUMNS).eq("manager_id", managerId).eq("review_month", reviewMonth),
    );
  }
}

export class SupabaseFocusAreaRepository implements FocusAreaRepository {
  async replaceForReview(reviewId: string, drafts: FocusAreaDraft[]): Promise<FocusArea[]> {
    const removed = await database.from("focus_areas").delete().eq("review_id", reviewId);
    if (removed.error) {
      console.error("[focus_areas.replaceForReview] DELETE failed:", {
        reviewId,
        error: removed.error,
      });
      throw new Error(removed.error.message);
    }

    if (drafts.length === 0) return [];

    const rows = drafts.map((draft) => ({
      review_id: reviewId,
      ...draft,
    }));

    return unwrapList(
      await database.from("focus_areas").insert(rows).select(FOCUS_COLUMNS),
    );
  }

  async findByReview(reviewId: string): Promise<FocusArea[]> {
    return unwrapList(
      await database.from("focus_areas").select(FOCUS_COLUMNS).eq("review_id", reviewId).order("id"),
    );
  }

  async findById(id: string): Promise<FocusArea | null> {
    return unwrap(await database.from("focus_areas").select(FOCUS_COLUMNS).eq("id", id).maybeSingle());
  }

  async updateStatus(id: string, status: FocusStatus): Promise<void> {
    const { error } = await database.from("focus_areas").update({ status }).eq("id", id);
    if (error) {
      console.error("[focus_areas.updateStatus] UPDATE failed:", {
        id,
        status,
        error,
      });
      throw new Error(error.message);
    }
  }
}