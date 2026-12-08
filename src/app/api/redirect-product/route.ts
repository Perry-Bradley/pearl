import { NextResponse } from "next/server";
import { getProductByIdOrSku } from "@/lib/store";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id") || "";
  if (id) {
    const prod = await getProductByIdOrSku(id);
    if (prod) {
      return NextResponse.redirect(new URL(`/products/${prod.url_slug}/`, req.url), 301);
    }
  }
  return NextResponse.redirect(new URL("/", req.url), 301);
}
