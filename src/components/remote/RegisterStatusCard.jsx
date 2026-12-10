import React from "react";
import { ShieldAlert, Wifi, WifiOff, AlertTriangle, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";

// One cashiered register on the Remote Workstation: connection, lock and override
// badges, the Pause and Logout controls, who is signed on, and its transactions.
// `flat` drops the card frame so it can sit inside the phone's detail sheet.
export default function RegisterStatusCard({ reg, tx, pending = [], currentOp, activeTx, csmApproval, onTogglePause, onLogout, onViewTx, flat = false }) {
  const frame = flat ? "" : `bg-white rounded-2xl border p-4 shadow-sm ${pending.length > 0 ? "border-amber-300 ring-2 ring-amber-200" : "border-gray-100"}`;
  return (
    <div className={frame}>
      {/* Register header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${reg.status === "online" ? "bg-green-500" : reg.status === "maintenance" ? "bg-amber-500" : "bg-gray-300"}`} />
          <div>
            <p className="font-semibold text-gray-900 text-sm">{reg.name}</p>
            <p className="text-gray-400 text-xs font-mono">{reg.register_id}</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-gray-400">
          {reg.status === "online" ? <Wifi className="w-3.5 h-3.5 text-green-500" /> : <WifiOff className="w-3.5 h-3.5" />}
          <span className={reg.status === "online" ? "text-green-600" : "capitalize"}>{reg.status}</span>
        </div>
      </div>

      {/* Paused badge */}
      {reg.paused && (
        <div className="mb-3 flex items-center gap-1.5 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5">
          <AlertTriangle className="w-3.5 h-3.5 text-red-500 flex-shrink-0" />
          <span className="text-red-700 text-xs font-bold">PAUSED — Register Locked</span>
        </div>
      )}

      {/* CSM key approval badge */}
      {csmApproval && (
        <div className="mb-3 flex items-center gap-1.5 bg-violet-50 border border-violet-200 rounded-lg px-2.5 py-1.5">
          <ShieldAlert className="w-3.5 h-3.5 text-violet-500 flex-shrink-0" />
          <span className="text-violet-700 text-xs font-bold">CSM APPROVED — {csmApproval.override_operator_name}</span>
        </div>
      )}

      {/* Pending override badge */}
      {pending.length > 0 && (
        <div className="mb-3 flex items-center gap-1.5 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
          <span className="text-amber-700 text-xs font-bold">{pending.length} override request{pending.length !== 1 ? "s" : ""} pending</span>
        </div>
      )}

      {/* Action buttons */}
      <div className="mb-3 flex gap-2">
        <Button onClick={() => onTogglePause(reg)} size="sm" variant={reg.paused ? "default" : "outline"} className={`flex-1 text-xs ${flat ? "h-11" : ""} ${reg.paused ? "bg-red-600 hover:bg-red-700 text-white" : "border-amber-200 text-amber-600 hover:bg-amber-50"}`}>
          {reg.paused ? "Unpause" : "Pause"}
        </Button>
        <Button onClick={() => onLogout(reg)} size="sm" variant="outline" className={`flex-1 text-xs ${flat ? "h-11" : ""} ${reg.remote_logout_requested ? "border-red-300 text-red-600 hover:bg-red-50" : "border-blue-200 text-blue-600 hover:bg-blue-50"}`}>
          {reg.remote_logout_requested ? "Force Logout" : "Logout"}
        </Button>
      </div>

      {/* Current Operator */}
      {reg.remote_logout_requested ? (
        <div className="mb-3 bg-amber-50 rounded-xl p-3 space-y-1.5 border border-amber-200">
          <p className="text-[10px] font-bold text-amber-600 uppercase tracking-wider">Remote Logout Requested</p>
          <p className="text-xs font-semibold text-gray-900">
            {currentOp ? `${currentOp.full_name} — logging out…` : "Operator logging out…"}
          </p>
          {reg.remote_logout_reason && (
            <p className="text-[10px] text-gray-500">Reason: {reg.remote_logout_reason}</p>
          )}
          {reg.remote_logout_requested_at && (() => {
            const remaining = Math.max(0, 10 * 60 * 1000 - (Date.now() - new Date(reg.remote_logout_requested_at).getTime()));
            const m = Math.floor(remaining / 60000);
            const s = Math.floor((remaining % 60000) / 1000);
            return <p className="text-[10px] text-amber-600 font-semibold">Auto-logout in {m}m {s}s</p>;
          })()}
        </div>
      ) : currentOp ? (
        <div className="mb-3 bg-blue-50 rounded-xl p-3 space-y-1.5 border border-blue-100">
          <p className="text-[10px] font-bold text-blue-600 uppercase tracking-wider">Logged In Operator</p>
          <div className="space-y-1">
            <p className="text-xs font-semibold text-gray-900">{currentOp.full_name}</p>
            <div className="flex justify-between text-[10px]">
              <span className="text-gray-500">ID: {currentOp.operator_id}</span>
              <span className={`font-bold px-1.5 py-0.5 rounded ${
                currentOp.role === "manager" ? "bg-red-100 text-red-700" :
                currentOp.role === "csm" ? "bg-amber-100 text-amber-700" :
                "bg-blue-100 text-blue-700"
              }`}>{currentOp.role === "manager" ? "Manager" : currentOp.role === "csm" ? "CSM" : "Cashier"}</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="mb-3 bg-gray-50 rounded-xl p-3 text-center">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Not Logged In</p>
        </div>
      )}

      {/* Active Transaction */}
      {activeTx ? (
        <div className="mb-3 bg-green-50 rounded-xl p-3 space-y-1.5 border border-green-100">
          <p className="text-[10px] font-bold text-green-600 uppercase tracking-wider">Active Transaction</p>
          <div className="space-y-1">
            <div className="flex justify-between items-center">
              <span className="font-mono text-xs text-gray-600">{activeTx.transaction_id}</span>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-green-200 text-green-700">In Progress</span>
            </div>
            <div className="text-xs">
              <p className="text-gray-800">{activeTx.items?.length || 0} item{activeTx.items?.length !== 1 ? "s" : ""}</p>
              <p className="text-gray-600 text-[10px]">Subtotal: ${(activeTx.subtotal || 0).toFixed(2)}</p>
            </div>
          </div>
        </div>
      ) : (
        <div className="mb-3 bg-gray-50 rounded-xl p-3 text-center">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">No Active Transaction</p>
        </div>
      )}

      {/* Last transaction */}
      <div className="bg-gray-50 rounded-xl p-3 space-y-1.5">
        <div className="flex items-center justify-between">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Last Transaction</p>
          {tx && (
            <button onClick={() => onViewTx(tx)} className="flex items-center gap-1 text-[10px] font-bold text-blue-600 hover:text-blue-700 transition-colors">
              <Eye className="w-3 h-3" /> View
            </button>
          )}
        </div>
        {tx ? (
          <>
            <div className="flex justify-between items-center">
              <span className="font-mono text-xs text-gray-600">{tx.transaction_id}</span>
              <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                tx.status === "completed" ? "bg-green-100 text-green-700" :
                tx.status === "voided" ? "bg-red-100 text-red-700" :
                tx.status === "refunded" ? "bg-purple-100 text-purple-700" :
                "bg-gray-100 text-gray-600"
              }`}>{tx.status}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-gray-500">{tx.operator_name || "—"}</span>
              <span className="font-bold text-gray-800">${tx.total?.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-[10px] text-gray-400">
              <span>{tx.items?.length || 0} item{tx.items?.length !== 1 ? "s" : ""} · {tx.payment_method}</span>
              <span>{new Date(tx.created_date).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}</span>
            </div>
          </>
        ) : (
          <p className="text-gray-400 text-xs text-center py-1">No transactions yet</p>
        )}
      </div>
    </div>
  );
}