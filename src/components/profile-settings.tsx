"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, FileUp, LoaderCircle, LogOut, Save, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { apiRequest, ApiError } from "@/lib/api-client";
import { AuthBrand } from "@/components/auth-brand";
import { Button, Card } from "@/components/ui/primitives";

type User = {
  id: string;
  email: string;
  name: string;
  organization: string | null;
  role: "CLIENT" | "ENGINEER" | "ADMIN";
};
type CurrentUser = { data: { user: User } };
type Notifications = {
  data: {
    unread: number;
    notifications: {
      id: string;
      title: string;
      body: string;
      readAt: string | null;
      createdAt: string;
    }[];
  };
};
type UploadResult = {
  data: {
    upload: {
      id: string;
      originalName: string;
      sizeBytes: number;
    };
  };
};

const profileSchema = z.object({
  name: z.string().trim().min(2).max(160),
  organization: z.string().trim().max(200),
});
type ProfileValues = z.infer<typeof profileSchema>;

export function ProfileSettings() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [uploadMessage, setUploadMessage] = useState("");
  const userQuery = useQuery({
    queryKey: ["current-user"],
    queryFn: () => apiRequest<CurrentUser>("/auth/me"),
    retry: false,
  });
  const notificationsQuery = useQuery({
    queryKey: ["notifications"],
    queryFn: () => apiRequest<Notifications>("/notifications?page=1&pageSize=10"),
    enabled: userQuery.isSuccess,
  });
  const form = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: "", organization: "" },
  });

  useEffect(() => {
    if (userQuery.data?.data.user) {
      form.reset({
        name: userQuery.data.data.user.name,
        organization: userQuery.data.data.user.organization ?? "",
      });
    }
  }, [form, userQuery.data]);

  const update = useMutation({
    mutationFn: (values: ProfileValues) =>
      apiRequest("/users/me", {
        method: "PATCH",
        body: JSON.stringify({
          name: values.name,
          organization: values.organization || null,
        }),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["current-user"] }),
  });
  const markRead = useMutation({
    mutationFn: (id: string) =>
      apiRequest(`/notifications/${id}/read`, { method: "PATCH" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["notifications"] }),
  });
  const logout = useMutation({
    mutationFn: () => apiRequest("/auth/logout", { method: "POST" }),
    onSuccess: () => {
      queryClient.clear();
      router.replace("/login");
      router.refresh();
    },
  });

  const uploadFile = async (file?: File) => {
    if (!file) return;
    setUploadMessage("");
    const formData = new FormData();
    formData.set("file", file);
    try {
      const result = await apiRequest<UploadResult>("/uploads", {
        method: "POST",
        body: formData,
      });
      setUploadMessage(
        `${result.data.upload.originalName} uploaded (${Math.ceil(result.data.upload.sizeBytes / 1024)} KB).`,
      );
    } catch (error) {
      setUploadMessage(
        error instanceof Error ? error.message : "The file could not be uploaded.",
      );
    }
  };

  if (userQuery.isPending) {
    return (
      <div className="grid min-h-72 place-items-center" role="status">
        <LoaderCircle className="animate-spin text-blue-600" size={28} />
      </div>
    );
  }

  if (userQuery.error) {
    const apiOffline =
      userQuery.error instanceof ApiError && userQuery.error.status >= 500;
    return (
      <main className="mx-auto max-w-xl px-4 py-16">
        <Card className="text-center">
          <h1 className="text-lg font-bold text-[#0a192f]">
            {apiOffline ? "Account service unavailable" : "Sign in required"}
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {userQuery.error.message}
          </p>
          <Link
            href="/login"
            className="mt-4 inline-flex text-sm font-semibold text-blue-700 hover:underline"
          >
            Go to sign in
          </Link>
        </Card>
      </main>
    );
  }

  const user = userQuery.data.data.user;
  const notifications = notificationsQuery.data?.data.notifications ?? [];

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-5">
        <AuthBrand />
      </div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-blue-700">
            Account workspace
          </p>
          <h1 className="mt-1 text-2xl font-bold text-[#0a192f]">
            Profile &amp; notifications
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {user.role === "ADMIN" && (
            <Link href="/admin" className="text-sm font-semibold text-blue-700 hover:underline">
              Admin dashboard
            </Link>
          )}
          <Button
            variant="outline"
            type="button"
            onClick={() => logout.mutate()}
            disabled={logout.isPending}
          >
            <LogOut size={16} /> Sign out
          </Button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-5">
        <div className="space-y-5 lg:col-span-3">
          <Card>
            <h2 className="mb-4 flex items-center gap-2 font-bold text-[#0a192f]">
              <UserRound size={18} /> Account details
            </h2>
            <p className="mb-4 text-sm text-slate-500">
              {user.email} · {user.role.toLowerCase()}
            </p>
            {update.error && (
              <p role="alert" className="mb-3 text-sm text-red-700">
                {update.error.message}
              </p>
            )}
            {update.isSuccess && (
              <p role="status" className="mb-3 text-sm text-emerald-700">
                Profile updated.
              </p>
            )}
            <form
              className="space-y-4"
              onSubmit={form.handleSubmit((values) => update.mutate(values))}
            >
              <label className="block text-sm font-medium text-slate-700">
                Full name
                <input {...form.register("name")} className="form-input mt-1.5" />
                {form.formState.errors.name && (
                  <span className="mt-1 block text-xs text-red-600">
                    {form.formState.errors.name.message}
                  </span>
                )}
              </label>
              <label className="block text-sm font-medium text-slate-700">
                Organisation
                <input
                  {...form.register("organization")}
                  className="form-input mt-1.5"
                />
              </label>
              <Button type="submit" disabled={update.isPending}>
                {update.isPending ? (
                  <LoaderCircle size={16} className="animate-spin" />
                ) : (
                  <Save size={16} />
                )}
                Save profile
              </Button>
            </form>
          </Card>

          <Card>
            <h2 className="mb-2 flex items-center gap-2 font-bold text-[#0a192f]">
              <FileUp size={18} /> Secure file upload
            </h2>
            <p className="mb-4 text-sm text-slate-500">
              PDF, PNG, JPEG or DOCX · maximum 5 MB.
            </p>
            <input
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.docx"
              onChange={(event) => {
                void uploadFile(event.target.files?.[0]);
                event.currentTarget.value = "";
              }}
              className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:font-semibold file:text-blue-700 hover:file:bg-blue-100"
            />
            {uploadMessage && (
              <p role="status" className="mt-3 text-sm text-slate-600">
                {uploadMessage}
              </p>
            )}
          </Card>
        </div>

        <Card className="lg:col-span-2">
          <h2 className="mb-4 flex items-center gap-2 font-bold text-[#0a192f]">
            <Bell size={18} /> Notifications
            {!!notificationsQuery.data?.data.unread && (
              <span className="rounded-full bg-blue-600 px-2 py-0.5 text-xs text-white">
                {notificationsQuery.data.data.unread} unread
              </span>
            )}
          </h2>
          {notificationsQuery.error && (
            <p role="alert" className="text-sm text-red-700">
              {notificationsQuery.error.message}
            </p>
          )}
          {notifications.length === 0 && !notificationsQuery.isPending ? (
            <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">
              You&apos;re all caught up. New project updates will appear here.
            </p>
          ) : (
            <ul className="space-y-2">
              {notifications.map((notification) => (
                <li
                  key={notification.id}
                  className={`rounded-lg border p-3 ${notification.readAt ? "border-slate-200" : "border-blue-200 bg-blue-50/60"}`}
                >
                  <p className="text-sm font-semibold text-[#0a192f]">
                    {notification.title}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">{notification.body}</p>
                  {!notification.readAt && (
                    <button
                      type="button"
                      onClick={() => markRead.mutate(notification.id)}
                      className="mt-2 text-xs font-semibold text-blue-700 hover:underline"
                    >
                      Mark as read
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </main>
  );
}
