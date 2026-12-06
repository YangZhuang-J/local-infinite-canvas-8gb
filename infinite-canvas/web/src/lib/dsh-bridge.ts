import { useAgentStore } from "@/stores/use-agent-store";
import type { CanvasAgentOp } from "@/lib/canvas/canvas-agent-ops";

/**
 * DeepSeek Harness 内嵌桥。
 *
 * 画布被 dsh-wujie-canvas 插件以 iframe 方式嵌入 DSH 时，插件会往 index.html 注入
 * /__dsh_bridge.js，该脚本从 window.__WUJIE_DSH_BRIDGE__ 读取画布状态、下发改动。
 *
 * 这里把画布自带的 Agent 上下文（useAgentStore.canvasContext）转成插件期望的两个方法：
 *   - getState()      读取当前项目的节点/连线/选区/视口
 *   - applyOps(ops)   批量增删改节点、连线、选中、设视口、触发生成
 *
 * 只在 VITE_DSH_EMBEDDED=1 的构建里安装，普通构建完全不受影响。
 */

const BRIDGE_KEY = "__WUJIE_DSH_BRIDGE__";

function embedded() {
    try {
        return Boolean((import.meta as { env?: Record<string, unknown> }).env?.VITE_DSH_EMBEDDED);
    } catch {
        return false;
    }
}

export function installWujieDshBridge() {
    if (!embedded()) return;
    if (typeof window === "undefined") return;
    if (window[BRIDGE_KEY]) return;

    const notOpen = () => new Error("画布尚未打开项目：请先在 DSH 里打开无界画布并进入一个项目");

    const bridge = {
        getState() {
            const context = useAgentStore.getState().canvasContext;
            if (!context) return { open: false, error: "画布尚未打开项目" };
            return { open: true, ...context.snapshot };
        },
        applyOps(ops?: CanvasAgentOp[]) {
            const context = useAgentStore.getState().canvasContext;
            if (!context) throw notOpen();
            const list = (Array.isArray(ops) ? ops : []).filter((op) => op && typeof op === "object" && "type" in op) as CanvasAgentOp[];
            const next = context.applyOps(list);
            return { open: true, ...next };
        },
    };

    Object.defineProperty(window, BRIDGE_KEY, { value: bridge, configurable: true, enumerable: false, writable: false });
}
