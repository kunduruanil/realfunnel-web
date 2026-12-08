import { forward } from "@/lib/proxy";

type Ctx = { params: Promise<{ path: string[] }> };

async function handle(request: Request, { params }: Ctx) {
  const { path } = await params;
  return forward(request, "PLATFORM_API_URL", path);
}

export { handle as GET, handle as POST, handle as PUT, handle as PATCH, handle as DELETE };
