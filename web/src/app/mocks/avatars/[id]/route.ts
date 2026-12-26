import { avatarFile } from "@/mocks/room-data";

/** A member's avatar from data/, by user ID. For development only. */
export async function GET(_: Request, { params }: RouteContext<"/mocks/avatars/[id]">) {
  if (process.env.NODE_ENV === "production") return new Response(null, { status: 404 });

  const file = avatarFile((await params).id);
  return file ? new Response(new Uint8Array(file), { headers: { "Content-Type": "image/png" } }) : new Response(null, { status: 404 });
}
