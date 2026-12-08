import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(req: NextRequest) {
  const { pathname, searchParams } = req.nextUrl;

  // Query-string product redirect (?id=... or /products?id=...)
  if (pathname === "/" || pathname === "/products" || pathname === "/products/") {
    const id = searchParams.get("id") || searchParams.get("product");
    if (id) {
      return NextResponse.redirect(new URL(`/api/redirect-product/?id=${encodeURIComponent(id)}`, req.url), 301);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/products", "/products/"],
};
