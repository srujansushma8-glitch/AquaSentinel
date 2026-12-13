import { NextRequest, NextResponse } from "next/server";

const BACKEND_INTERNAL_URL = (
  process.env.AQUASENTINEL_INTERNAL_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  "https://aquasentinel-api-l84y.onrender.com"
).replace(/\/+$/, "");

const UPSTREAM_TIMEOUT_MS = 25_000;

function jsonErrorEnvelope(
  status: number,
  code: string,
  message: string,
  requestId: string
): NextResponse {
  return NextResponse.json(
    {
      error: {
        code,
        message,
        details: {},
        request_id: requestId,
        timestamp: new Date().toISOString(),
      },
    },
    { status }
  );
}

async function forwardToBackend(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<NextResponse> {
  const { path } = await context.params;
  const joinedPath = (path ?? []).join("/");
  const search = request.nextUrl.search || "";
  const targetUrl = `${BACKEND_INTERNAL_URL}/api/${joinedPath}${search}`;
  const requestId =
    request.headers.get("x-request-id") || `proxy_${crypto.randomUUID().slice(0, 12)}`;

  const forwardHeaders = new Headers();
  const forwardable = [
    "authorization",
    "content-type",
    "cookie",
    "accept",
    "x-request-id",
  ];
  for (const key of forwardable) {
    const val = request.headers.get(key);
    if (val) forwardHeaders.set(key, val);
  }
  forwardHeaders.set("x-request-id", requestId);

  const method = request.method.toUpperCase();
  const hasBody = method !== "GET" && method !== "HEAD" && method !== "OPTIONS";
  const bodyBuffer = hasBody ? await request.arrayBuffer() : undefined;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

  try {
    const upstream = await fetch(targetUrl, {
      method,
      headers: forwardHeaders,
      body: bodyBuffer && bodyBuffer.byteLength > 0 ? bodyBuffer : undefined,
      signal: controller.signal,
      cache: "no-store",
      redirect: "manual",
    });

    const respHeaders = new Headers();
    const contentType = upstream.headers.get("content-type");
    if (contentType) respHeaders.set("content-type", contentType);
    const respReqId = upstream.headers.get("x-request-id");
    if (respReqId) respHeaders.set("x-request-id", respReqId);

    const getSetCookie = (
      upstream.headers as Headers & { getSetCookie?: () => string[] }
    ).getSetCookie;
    if (typeof getSetCookie === "function") {
      for (const cookieVal of getSetCookie.call(upstream.headers)) {
        respHeaders.append("set-cookie", cookieVal);
      }
    } else {
      const singleCookie = upstream.headers.get("set-cookie");
      if (singleCookie) respHeaders.set("set-cookie", singleCookie);
    }

    const payload = await upstream.arrayBuffer();
    const responseBody =
      upstream.status === 204 || upstream.status === 304 ? null : payload;
    return new NextResponse(responseBody, {
      status: upstream.status,
      headers: respHeaders,
    });
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      return jsonErrorEnvelope(
        504,
        "GATEWAY_TIMEOUT",
        "FastAPI authentication service took too long to respond.",
        requestId
      );
    }
    return jsonErrorEnvelope(
      503,
      "BACKEND_UNAVAILABLE",
      `Unable to reach upstream FastAPI backend (${BACKEND_INTERNAL_URL}).`,
      requestId
    );
  } finally {
    clearTimeout(timer);
  }
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<NextResponse> {
  return forwardToBackend(request, context);
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<NextResponse> {
  return forwardToBackend(request, context);
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<NextResponse> {
  return forwardToBackend(request, context);
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<NextResponse> {
  return forwardToBackend(request, context);
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<NextResponse> {
  return forwardToBackend(request, context);
}
