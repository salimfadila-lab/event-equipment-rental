import { auth } from "@/lib/auth/server";

// Same-origin proxy to Neon Auth (sign-in, sign-up, session, token, ...).
type Handlers = ReturnType<ReturnType<typeof auth>["handler"]>;
const handler = (method: keyof Handlers) => (req: Request, ctx: { params: Promise<{ path: string[] }> }) => auth().handler()[method](req, ctx);

export const GET = handler("GET");
export const POST = handler("POST");
export const PUT = handler("PUT");
export const PATCH = handler("PATCH");
export const DELETE = handler("DELETE");
