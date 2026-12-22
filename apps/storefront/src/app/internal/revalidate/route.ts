import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const secret = process.env.REVALIDATE_SECRET ?? "";
  const auth = req.headers.get("authorization") ?? "";
  if (!secret) {
    return NextResponse.json({ message: "REVALIDATE_SECRET تنظیم نشده است." }, { status: 503 });
  }
  if (auth !== `Bearer ${secret}`) {
    return NextResponse.json({ message: "دسترسی ندارید." }, { status: 401 });
  }
  revalidateTag("home", { expire: 0 });
  revalidateTag("products", { expire: 0 });
  revalidatePath("/", "page");
  return NextResponse.json({ ok: true });
}
