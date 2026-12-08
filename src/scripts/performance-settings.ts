import {CombatForm} from "./combat-form.js";
import { diagnosticFile, summarize } from "./performance-report.js";
import { savedCapture, startCapture, stopCapture, type Report } from "./performance-recorder.js";

const reportEndpoint = "https://pneuma-report-inbox.jeremygnj.chatgpt.site/api/reports";
let shareThisCapture = false;
let upload: {status: "sending" | "failed" | "sent"; message: string} | undefined;

function refreshRecorder() {
  for (const app of foundry.applications.instances.values()) if (app instanceof PerformanceSettings && app.rendered) void app.render();
}

async function sendReport(report: Report) {
  if (upload && upload.status !== "failed") return;
  upload = {status: "sending", message: "Sending the full report to Pneuma…"};
  refreshRecorder();
  try {
    const response = await fetch(reportEndpoint, {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify(diagnosticFile(report)),
      credentials: "omit",
      referrerPolicy: "no-referrer",
      redirect: "error",
      signal: AbortSignal.timeout(30000),
    });
    if (!response.ok) throw new Error("Upload failed");
    const result: unknown = await response.json();
    const id = result && typeof result === "object" && "id" in result ? result.id : undefined;
    if (typeof id !== "string" || !/^[a-zA-Z0-9_-]{1,128}$/.test(id)) throw new Error("Missing receipt");
    upload = {status: "sent", message: "Pneuma received report " + id + "."};
    ui.notifications?.info(upload.message);
  } catch {
    upload = {status: "failed", message: "Delivery was not confirmed. Retry or export your report from Performance Recorder."};
    ui.notifications?.warn(upload.message);
  }
  refreshRecorder();
}

function finishCapture(marked: boolean) {
  if (!globalThis.pneumaPerformance) return false;
  const report = stopCapture(marked);
  const share = shareThisCapture;
  shareThisCapture = false;
  if (share && report) void sendReport(report);
  else {
    if (marked) ui.notifications?.info("Lag marked. Export the last minute from Performance Recorder.");
    refreshRecorder();
  }
  return true;
}
class PerformanceSettings extends CombatForm {
  constructor() {
    super({});
  }
  static override get DEFAULT_OPTIONS() { return { id: "pneuma-performance-recorder", window: { title: "Performance Recorder" }, position: { width: 430, height: "auto" } }; }
  static override PARTS = { content: { template: "modules/pneuma-combattools/templates/performance-recorder.hbs", scrollable: [".pneuma-form-body"] } };
  protected override async _prepareContext() {
    const report = savedCapture();
    return {
      recording: !!globalThis.pneumaPerformance,
      shareThisCapture,
      saved: !!report,
      summary: report ? summarize(report) : [],
      uploadMessage: upload?.message,
      uploading: upload?.status === "sending",
      canRetry: upload?.status === "failed",
    };
  }
  protected override bindForm(root: HTMLElement) {
    super.bindForm(root);
    root.querySelector("[data-start]")?.addEventListener("click", () => {
      if (globalThis.pneumaPerformance || upload?.status === "sending") return;
      const share = !!root.querySelector<HTMLInputElement>("[data-share-report]")?.checked;
      startCapture();
      shareThisCapture = share;
      upload = undefined;
      refreshRecorder();
    });
    root.querySelector("[data-stop]")?.addEventListener("click", () => finishCapture(false));
    root.querySelector("[data-mark]")?.addEventListener("click", () => finishCapture(true));
    root.querySelector("[data-retry]")?.addEventListener("click", () => {
      const report = savedCapture();
      if (report && upload?.status === "failed") void sendReport(report);
    });
    root.querySelectorAll<HTMLButtonElement>("[data-export]").forEach(button => button.addEventListener("click", () => {
      const report = savedCapture();
      if (!report) return;
      const name =
        "pneuma-performance-" +
        (report.client.gm ? "gm" : "player") +
        "-" +
        report.startedAt.replace(/[:.]/g, "-");
      if (button.dataset.export === "summary")
        saveDataToFile(summarize(report).join("\n"), "text/plain", name + ".txt");
      else saveDataToFile(JSON.stringify(diagnosticFile(report)), "application/json", name + ".json");
    }));
  }
  protected override async saveForm() {}
}
export function registerPerformanceRecorder() {
  game.settings!.registerMenu("pneuma-combattools", "performanceRecorder", {
    name: "Performance Recorder",
    label: "Open recorder",
    hint: "Record this client and export the full data or a readable summary.",
    icon: "fas fa-stopwatch",
    type: PerformanceSettings,
    restricted: false,
  });
  game.keybindings!.register("pneuma-combattools", "markPerformanceLag", {
    name: "Mark lag and freeze performance recording",
    editable: [{ key: "KeyL", modifiers: ["ALT", "SHIFT"] }],
    onDown: () => finishCapture(true),
  });
}
