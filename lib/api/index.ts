import { createClient } from "@/lib/supabase/client";
import { demoApi } from "./demo/api";
import { supabaseApi } from "./supabase";
import type { Api } from "./types";

const client = createClient();
/** Without Supabase keys the site runs as a demo, with data kept in the browser. */
export const api: Api = client ? supabaseApi(client) : demoApi();
