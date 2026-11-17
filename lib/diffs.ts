// Mock diffs per file. Lines: "+" added, "-" removed, " " context. `at` = line number the finding anchors to (index in lines, 0-based).
export type DiffFile = { file: string; lines: string[] };
const mk = (file: string, lines: string[]): DiffFile => ({ file, lines });
export const DIFFS: Record<string, DiffFile> = {
  "api/billing/webhook.ts": mk("api/billing/webhook.ts", [" export async function POST(req: Request) {", "   const body = await req.text();", "+  const event = JSON.parse(body);", "+  if (event.event === \"payment.captured\") {", "+    await db.update(workspaces).set({ plan: \"pro\", credits: 100 })", "+      .where(eq(workspaces.id, event.payload.notes.workspaceId));", "+  }", "   return new Response(\"ok\");", " }"]),
  "api/billing/order.ts": mk("api/billing/order.ts", [" export async function createOrder(ws: string) {", "+  const order = await razorpay.orders.create({ amount: PRO_PRICE, currency: \"INR\" });", "+  return order;", " }"]),
  "components/PlanCard.tsx": mk("components/PlanCard.tsx", [" export function PlanCard({ plan }: Props) {", "-  return <div>{plan.price}</div>;", "+  const label = \"Rs \" + (plan.price / 100).toFixed(2);", "+  return <div>{label}</div>;", " }"]),
  "api/auth/session.ts": mk("api/auth/session.ts", [" export function setSession(res: Response, id: string) {", "+  res.headers.append(\"Set-Cookie\", `sid=${id}; Path=/; Secure`);", " }"]),
  "lib/db/queries.ts": mk("lib/db/queries.ts", [" export async function loadTasks(ids: string[]) {", "+  const out = [];", "+  for (const id of ids) out.push(await db.query.tasks.findFirst({ where: eq(tasks.id, id) }));", "+  return out;", " }"]),
  "api/requests/create.ts": mk("api/requests/create.ts", [" export async function createRequest(input: Input) {", "+  const row = await db.insert(requests).values({ title: input.title }).returning();", "+  return row[0];", " }"]),
  "components/Form.tsx": mk("components/Form.tsx", [" export function Form() {", "+  const [tmp, setTmp] = useState(0);", "   const [title, setTitle] = useState(\"\");", " }"]),
  "api/upload.ts": mk("api/upload.ts", [" export async function POST(req: Request) {", "+  const file = (await req.formData()).get(\"file\") as File;", "+  await storage.put(file.name, file);", " }"]),
  "lib/format.ts": mk("lib/format.ts", [" export function fmtDate(d: Date) {", "+  return d.toLocaleDateString(\"en-US\");", " }"]),
  "components/Theme.tsx": mk("components/Theme.tsx", [" export function Theme({ children }: Props) {", "+  useEffect(() => { document.documentElement.dataset.theme = read(); }, []);", " }"]),
};
export const fallbackDiff = (file: string): DiffFile => mk(file, [" // changes in " + file, "+  // ...", " "]);
