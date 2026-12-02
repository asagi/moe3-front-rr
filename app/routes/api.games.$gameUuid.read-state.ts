import { data } from "react-router";
import {
  ApiError,
  getReadState,
  putReadStateChannel,
} from "~/lib/api.server";
import { getApiAuth, getSessionStorage } from "~/lib/session.server";
import type { Route } from "./+types/api.games.$gameUuid.read-state";

// チャットの既読の位置の API を中継する。
// ブラウザからはトークンを付けられないので、ここでセッションのトークン（と視点変更）を付ける

const authOf = async (request: Request) =>
  getApiAuth(await getSessionStorage().getSession(request.headers.get("Cookie")));

/** GET: 既読の位置（SSE の read_state を受けたときに読み直す）。ログインしていなければ null */
export async function loader({ request, params }: Route.LoaderArgs) {
  const auth = await authOf(request);
  if (!auth) return data(null);
  try {
    return data(await getReadState(params.gameUuid, auth));
  } catch (e) {
    if (e instanceof ApiError) return data(null, { status: e.status });
    throw e;
  }
}

/** POST { channelId, messageUuid }: チャンネルをここまで読んだ */
export async function action({ request, params }: Route.ActionArgs) {
  const auth = await authOf(request);
  if (!auth) return data(null, { status: 401 });
  const body = (await request.json().catch(() => null)) as {
    channelId?: unknown;
    messageUuid?: unknown;
  } | null;
  if (typeof body?.channelId !== "string" || typeof body.messageUuid !== "string")
    return data(null, { status: 400 });
  try {
    return data(
      await putReadStateChannel(params.gameUuid, body.channelId, body.messageUuid, auth),
    );
  } catch (e) {
    if (e instanceof ApiError) return data(null, { status: e.status });
    throw e;
  }
}
