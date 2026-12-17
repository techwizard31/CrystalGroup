export type Role = "manager" | "employee";
export type Score = 1 | 2 | 3 | 4 | 5;
export type FocusStatus = "pending" | "done";

export interface User {
  id: string;
  name: string;
  username: string;
  role: Role;
  managerId: string | null;
}

export interface Scores {
  outputQuality: Score;
  attendance: Score;
  teamwork: Score;
}

export interface ReviewInput extends Scores {
  employeeId: string;
  reviewMonth: string; // YYYY-MM-01
  comment: string;
}

export interface NewReview extends ReviewInput {
  managerId: string;
}

export interface Review extends NewReview {
  id: string;
  createdAt: string;
}

export interface FocusAreaDraft {
  title: string;
  action: string;
  evidence: string;
}

export interface FocusArea extends FocusAreaDraft {
  id: string;
  reviewId: string;
  status: FocusStatus;
}

// Contracts: services depend on these, never on Supabase or Gemini directly.
export interface UserRepository {
  findById(id: string): Promise<User | null>;
  findByUsername(username: string): Promise<User | null>;
  findTeam(managerId: string): Promise<User[]>;
}

export interface ReviewRepository {
  create(review: NewReview): Promise<Review>;
  findByEmployee(employeeId: string): Promise<Review[]>; // newest first
  findByMonth(managerId: string, reviewMonth: string): Promise<Review[]>;
}

export interface FocusAreaRepository {
  replaceForReview(reviewId: string, drafts: FocusAreaDraft[]): Promise<FocusArea[]>;
  findByReview(reviewId: string): Promise<FocusArea[]>;
  findById(id: string): Promise<FocusArea | null>;
  updateStatus(id: string, status: FocusStatus): Promise<void>;
}

export interface GrowthProvider {
  suggest(history: Review[]): Promise<FocusAreaDraft[]>; // empty if evidence is too thin
}
