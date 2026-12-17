import { Card, Skeleton } from "@/components/ui";

export default function EmployeeDetailLoading() {
  return (
    <main className="mx-auto max-w-5xl px-6 py-8 space-y-8">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-24" />
        </div>
        <Skeleton className="h-10 w-28 rounded-lg" />
      </div>

      <Card className="p-6 space-y-5">
        <Skeleton className="h-6 w-64" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-10 w-36 rounded-lg" />
      </Card>

      <Card className="p-6 space-y-4">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-20 w-full rounded-lg" />
        <Skeleton className="h-20 w-full rounded-lg" />
      </Card>
    </main>
  );
}