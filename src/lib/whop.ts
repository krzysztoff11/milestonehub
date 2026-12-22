import { headers } from "next/headers";

export interface WhopContext {
  userId: string;
  accessLevel: "admin" | "customer";
  isPro: boolean;
  isDemoMode: boolean;
  proCheckoutUrl: string;
}

function decodeJwtSub(token: string): string | null {
  try {
    const parts = token.split(".");
    if (parts.length < 2) return null;
    const payload = JSON.parse(
      Buffer.from(parts[1], "base64url").toString("utf8")
    ) as { sub?: string };
    return typeof payload.sub === "string" && payload.sub.length > 0
      ? payload.sub
      : null;
  } catch {
    return null;
  }
}

async function checkWhopAccess(
  userId: string,
  resourceId: string
): Promise<{ hasAccess: boolean; accessLevel: "admin" | "customer" | "no_access" }> {
  const apiKey = process.env.WHOP_API_KEY;
  if (!apiKey) {
    return { hasAccess: true, accessLevel: "admin" };
  }

  try {
    const res = await fetch(
      `https://api.whop.com/api/v1/users/${encodeURIComponent(
        userId
      )}/access/${encodeURIComponent(resourceId)}`,
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
        },
        cache: "no-store",
      }
    );
    if (!res.ok) {
      return { hasAccess: true, accessLevel: "customer" };
    }
    const data = (await res.json()) as {
      has_access?: boolean;
      access_level?: string;
    };
    const level =
      data.access_level === "admin"
        ? "admin"
        : data.has_access
        ? "customer"
        : "no_access";
    return { hasAccess: Boolean(data.has_access), accessLevel: level };
  } catch {
    return { hasAccess: true, accessLevel: "customer" };
  }
}

export async function resolveWhopContext(
  resourceId: string
): Promise<WhopContext> {
  const proProductId =
    process.env.NEXT_PUBLIC_WHOP_PRO_PRODUCT_ID || "prod_milestonehub_agency";
  const proCheckoutUrl = `https://whop.com/checkout/${proProductId}/`;

  const hdrs = await headers();
  const userToken = hdrs.get("x-whop-user-token");

  if (!userToken) {
    // Graceful interactive preview outside the iframe (e.g. App Store review / /discover preview)
    return {
      userId: "demo_client_01",
      accessLevel: "admin",
      isPro: false,
      isDemoMode: true,
      proCheckoutUrl,
    };
  }

  const userId = decodeJwtSub(userToken);
  if (!userId) {
    return {
      userId: "demo_client_01",
      accessLevel: "customer",
      isPro: false,
      isDemoMode: true,
      proCheckoutUrl,
    };
  }

  const [resourceAccess, proAccess] = await Promise.all([
    checkWhopAccess(userId, resourceId),
    proProductId
      ? checkWhopAccess(userId, proProductId)
      : Promise.resolve({ hasAccess: false, accessLevel: "no_access" as const }),
  ]);

  return {
    userId,
    accessLevel: resourceAccess.accessLevel === "admin" ? "admin" : "customer",
    isPro: proAccess.hasAccess,
    isDemoMode: false,
    proCheckoutUrl,
  };
}
