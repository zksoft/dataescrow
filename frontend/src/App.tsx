import { useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { parseEther, formatEther } from "viem";
const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ABI = [
  { name: "create", type: "function", stateMutability: "payable", inputs: [{ name: "beneficiary", type: "address" }, { name: "desc", type: "string" }], outputs: [{ type: "uint256" }] },
  { name: "release", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "refund", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "getEscrow", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ name: "depositor", type: "address" }, { name: "beneficiary", type: "address" }, { name: "amount", type: "uint256" }, { name: "desc", type: "string" }, { name: "released", type: "bool" }, { name: "refunded", type: "bool" }, { name: "createdAt", type: "uint256" }] },
  { name: "getMySent", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256[]" }] },
  { name: "getMyReceived", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256[]" }] },
  { name: "totalEscrows", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
] as const;
const s: Record<string, React.CSSProperties> = {
  page: { minHeight: "100vh", background: "#080b14", color: "#e2e8f0", fontFamily: "Inter,sans-serif", padding: "24px" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 },
  title: { fontSize: 24, fontWeight: 700, color: "#4ade80" },
  tabs: { display: "flex", gap: 8, marginBottom: 24 },
  tab: (a: boolean) => ({ padding: "8px 20px", borderRadius: 8, border: "none", cursor: "pointer", background: a ? "#4ade80" : "#1e2533", color: a ? "#000" : "#94a3b8", fontWeight: 600 }),
  card: { background: "#111827", borderRadius: 12, padding: 20, marginBottom: 16, border: "1px solid #1e2533" },
  label: { display: "block", fontSize: 13, color: "#94a3b8", marginBottom: 6 },
  input: { width: "100%", background: "#1e2533", border: "1px solid #374151", borderRadius: 8, padding: "10px 14px", color: "#e2e8f0", fontSize: 14, boxSizing: "border-box" as const, marginBottom: 14 },
  btn: { background: "#4ade80", color: "#000", border: "none", borderRadius: 8, padding: "10px 20px", fontWeight: 700, cursor: "pointer", fontSize: 14, marginRight: 8 },
};
function EscCard({ id, mode }: { id: bigint; mode: "sent" | "received" }) {
  const { address } = useAccount();
  const { data } = useReadContract({ address: ADDR, abi: ABI, functionName: "getEscrow", args: [id] });
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading } = useWaitForTransactionReceipt({ hash });
  if (!data) return null;
  const [depositor, beneficiary, amount, desc, released, refunded] = data as [string, string, bigint, string, boolean, boolean, bigint];
  const isDepositor = depositor.toLowerCase() === address?.toLowerCase();
  const status = released ? "Released" : refunded ? "Refunded" : "Pending";
  return (
    <div style={s.card}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
        <span style={{ fontWeight: 700 }}>🤝 {desc || "Escrow #" + id}</span>
        <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 12, background: released ? "#15803d22" : refunded ? "#1e2533" : "#4ade8022", color: released ? "#4ade80" : refunded ? "#64748b" : "#4ade80" }}>{status}</span>
      </div>
      <div style={{ color: "#4ade80", fontWeight: 700, marginBottom: 8 }}>{formatEther(amount)} ETH</div>
      <div style={{ fontSize: 12, color: "#64748b", marginBottom: 8 }}>{mode === "sent" ? "To: " + beneficiary.slice(0, 14) + "..." : "From: " + depositor.slice(0, 14) + "..."}</div>
      {!released && !refunded && isDepositor && mode === "sent" && <button style={{ ...s.btn, fontSize: 12, opacity: isPending || isLoading ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "release", args: [id] })} disabled={isPending || isLoading}>{isPending || isLoading ? "..." : "Release"}</button>}
      {!released && !refunded && !isDepositor && mode === "received" && <button style={{ ...s.btn, background: "#1e2533", color: "#e2e8f0", fontSize: 12 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "refund", args: [id] })} disabled={isPending || isLoading}>Refund</button>}
    </div>
  );
}
export default function App() {
  const { isConnected } = useAccount();
  const [tab, setTab] = useState<"sent" | "received" | "create">("sent");
  const [form, setForm] = useState({ beneficiary: "", desc: "", amount: "0.01" });
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: confirming } = useWaitForTransactionReceipt({ hash });
  const { data: mySent } = useReadContract({ address: ADDR, abi: ABI, functionName: "getMySent" });
  const { data: myReceived } = useReadContract({ address: ADDR, abi: ABI, functionName: "getMyReceived" });
  const { data: total } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalEscrows" });
  return (
    <div style={s.page}>
      <div style={s.header}>
        <div><div style={s.title}>🤝 DataEscrow</div><div style={{ fontSize: 13, color: "#64748b" }}>ETH escrow service • {total?.toString() ?? 0} escrows</div></div>
        <ConnectButton />
      </div>
      {!isConnected ? <div style={{ textAlign: "center", padding: 60, color: "#64748b" }}>Connect wallet to send or receive</div> : (
        <>
          <div style={s.tabs}>
            <button style={s.tab(tab === "sent")} onClick={() => setTab("sent")}>Sent</button>
            <button style={s.tab(tab === "received")} onClick={() => setTab("received")}>Received</button>
            <button style={s.tab(tab === "create")} onClick={() => setTab("create")}>Create</button>
          </div>
          {tab === "sent" && <div>{(mySent as bigint[])?.length ? (mySent as bigint[]).map(id => <EscCard key={id.toString()} id={id} mode="sent" />) : <div style={{ color: "#64748b", padding: 20 }}>No escrows sent</div>}</div>}
          {tab === "received" && <div>{(myReceived as bigint[])?.length ? (myReceived as bigint[]).map(id => <EscCard key={id.toString()} id={id} mode="received" />) : <div style={{ color: "#64748b", padding: 20 }}>No escrows received</div>}</div>}
          {tab === "create" && (
            <div style={s.card}>
              <div style={{ fontWeight: 700, marginBottom: 16 }}>Create Escrow</div>
              <label style={s.label}>Beneficiary Address</label>
              <input style={s.input} value={form.beneficiary} onChange={e => setForm({ ...form, beneficiary: e.target.value })} placeholder="0x..." />
              <label style={s.label}>Description</label>
              <input style={s.input} value={form.desc} onChange={e => setForm({ ...form, desc: e.target.value })} placeholder="Payment for service..." />
              <label style={s.label}>Amount (ETH)</label>
              <input type="number" style={s.input} value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} step="0.001" />
              <button style={{ ...s.btn, opacity: isPending || confirming ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "create", args: [form.beneficiary as `0x${string}`, form.desc], value: parseEther(form.amount || "0") })} disabled={isPending || confirming}>{isPending || confirming ? "Creating..." : "Create Escrow 🤝"}</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
