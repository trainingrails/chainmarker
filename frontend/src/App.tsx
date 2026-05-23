import { useState, useEffect } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { formatDistanceToNow, shortAddr } from "./utils";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ABI = [
  { name: "mark", type: "function", stateMutability: "nonpayable", inputs: [{ name: "url", type: "string" }, { name: "title", type: "string" }, { name: "note", type: "string" }, { name: "tag", type: "string" }], outputs: [{ name: "", type: "uint256" }] },
  { name: "getRecent", type: "function", stateMutability: "view", inputs: [{ name: "count", type: "uint256" }], outputs: [{ name: "authors", type: "address[]" }, { name: "urls", type: "string[]" }, { name: "titles", type: "string[]" }, { name: "notes", type: "string[]" }, { name: "tags", type: "string[]" }, { name: "timestamps", type: "uint256[]" }] },
  { name: "getByTag", type: "function", stateMutability: "view", inputs: [{ name: "tag", type: "string" }, { name: "count", type: "uint256" }], outputs: [{ name: "authors", type: "address[]" }, { name: "urls", type: "string[]" }, { name: "titles", type: "string[]" }, { name: "timestamps", type: "uint256[]" }] },
  { name: "getMyMarkerIds", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256[]" }] },
  { name: "getTags", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "string[]" }] },
  { name: "total", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
  { name: "totalMarkers", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
] as const;

const ACCENT = "#fcd34d";

export default function App() {
  const { address } = useAccount();
  const [tab, setTab] = useState<"feed" | "tags" | "add">("feed");
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [tag, setTag] = useState("");
  const [filterTag, setFilterTag] = useState("");
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();

  const { writeContract, isPending } = useWriteContract();
  const { isSuccess } = useWaitForTransactionReceipt({ hash: txHash });
  const { data: totalData } = useReadContract({ address: ADDR, abi: ABI, functionName: "total" });
  const { data: recent, refetch } = useReadContract({ address: ADDR, abi: ABI, functionName: "getRecent", args: [BigInt(20)] });
  const { data: allTags } = useReadContract({ address: ADDR, abi: ABI, functionName: "getTags" });
  const { data: tagResults } = useReadContract({ address: ADDR, abi: ABI, functionName: "getByTag", args: filterTag ? [filterTag, BigInt(20)] : undefined, query: { enabled: !!filterTag } });

  useEffect(() => { if (isSuccess) { refetch(); setUrl(""); setTitle(""); setNote(""); setTag(""); setTxHash(undefined); setTab("feed"); } }, [isSuccess]);

  function doMark() {
    writeContract({ address: ADDR, abi: ABI, functionName: "mark", args: [url, title, note, tag] }, { onSuccess: h => setTxHash(h) });
  }

  const authors = (recent as any)?.[0] ?? [];
  const urls = (recent as any)?.[1] ?? [];
  const titles = (recent as any)?.[2] ?? [];
  const notes = (recent as any)?.[3] ?? [];
  const tags = (recent as any)?.[4] ?? [];
  const times = (recent as any)?.[5] ?? [];
  const allTagList = (allTags as string[]) ?? [];
  const tagAuthors = (tagResults as any)?.[0] ?? [];
  const tagUrls = (tagResults as any)?.[1] ?? [];
  const tagTitles = (tagResults as any)?.[2] ?? [];
  const tagTimes = (tagResults as any)?.[3] ?? [];

  function MarkerCard({ url, title, note, tag, author, timestamp }: any) {
    return (
      <div style={{ background: "#1e293b", borderRadius: 10, padding: "12px 16px", marginBottom: 8, borderLeft: `3px solid ${ACCENT}` }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 6 }}>
          <a href={url} target="_blank" rel="noopener noreferrer" style={{ color: ACCENT, fontWeight: 600, fontSize: 14, textDecoration: "none" }}>{title || url}</a>
          {tag && <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 10, background: ACCENT + "22", color: ACCENT }}>{tag}</span>}
        </div>
        {note && <div style={{ fontSize: 12, color: "#94a3b8", marginBottom: 6 }}>{note}</div>}
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "#475569" }}>
          <span>{shortAddr(author)}</span>
          <span>{formatDistanceToNow(Number(timestamp))}</span>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: "#080b14" }}>
      <div style={{ maxWidth: 600, margin: "0 auto", padding: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: ACCENT }}>🔖 ChainMarker</div>
            <div style={{ fontSize: 12, color: "#64748b" }}>{totalData?.toString() ?? "0"} bookmarks on-chain</div>
          </div>
          <ConnectButton />
        </div>

        <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
          {(["feed", "tags", "add"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} style={{ flex: 1, padding: 8, borderRadius: 8, border: "none", cursor: "pointer", background: tab === t ? ACCENT : "#1e293b", color: tab === t ? "#000" : "#94a3b8", fontWeight: 600, fontSize: 13, textTransform: "capitalize" }}>
              {t === "feed" ? "Recent" : t === "tags" ? "By Tag" : "Bookmark"}
            </button>
          ))}
        </div>

        {tab === "feed" && (
          <div>
            {authors.length === 0 ? (
              <div style={{ textAlign: "center", color: "#64748b", padding: 40 }}>No bookmarks yet. Add the first one!</div>
            ) : (
              authors.map((_: any, i: number) => (
                <MarkerCard key={i} url={urls[i]} title={titles[i]} note={notes[i]} tag={tags[i]} author={authors[i]} timestamp={times[i]} />
              ))
            )}
          </div>
        )}

        {tab === "tags" && (
          <div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 14 }}>
              <button onClick={() => setFilterTag("")} style={{ padding: "5px 12px", borderRadius: 14, border: "none", background: !filterTag ? ACCENT : "#334155", color: !filterTag ? "#000" : "#94a3b8", cursor: "pointer", fontSize: 12, fontWeight: !filterTag ? 700 : 400 }}>All</button>
              {allTagList.map(t => (
                <button key={t} onClick={() => setFilterTag(t)} style={{ padding: "5px 12px", borderRadius: 14, border: "none", background: filterTag === t ? ACCENT : "#334155", color: filterTag === t ? "#000" : "#94a3b8", cursor: "pointer", fontSize: 12, fontWeight: filterTag === t ? 700 : 400 }}>{t}</button>
              ))}
            </div>
            {filterTag && tagAuthors.length > 0 ? (
              tagAuthors.map((_: any, i: number) => (
                <MarkerCard key={i} url={tagUrls[i]} title={tagTitles[i]} note="" tag={filterTag} author={tagAuthors[i]} timestamp={tagTimes[i]} />
              ))
            ) : filterTag ? (
              <div style={{ textAlign: "center", color: "#64748b", padding: 20 }}>No bookmarks tagged "{filterTag}"</div>
            ) : (
              <div style={{ textAlign: "center", color: "#64748b", padding: 20 }}>Select a tag above to filter</div>
            )}
          </div>
        )}

        {tab === "add" && (
          <div style={{ background: "#1e293b", borderRadius: 12, padding: 20 }}>
            {!address ? <div style={{ textAlign: "center", color: "#64748b", padding: 24 }}>Connect wallet to bookmark</div> : (
              <>
                <div style={{ marginBottom: 12 }}>
                  <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 6 }}>URL</div>
                  <input value={url} onChange={e => setUrl(e.target.value)} placeholder="https://..." style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box" }} />
                </div>
                <div style={{ marginBottom: 12 }}>
                  <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 6 }}>Title</div>
                  <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Description or page title" style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box" }} />
                </div>
                <div style={{ marginBottom: 12 }}>
                  <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 6 }}>Note (optional)</div>
                  <input value={note} onChange={e => setNote(e.target.value)} placeholder="Why save this?" style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box" }} />
                </div>
                <div style={{ marginBottom: 18 }}>
                  <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 6 }}>Tag (optional)</div>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 6 }}>
                    {["DeFi", "Tool", "News", "Tutorial", "Game", "Community"].map(t => (
                      <button key={t} onClick={() => setTag(t)} style={{ padding: "4px 10px", borderRadius: 12, border: "none", background: tag === t ? ACCENT : "#334155", color: tag === t ? "#000" : "#94a3b8", cursor: "pointer", fontSize: 11 }}>{t}</button>
                    ))}
                  </div>
                  <input value={tag} onChange={e => setTag(e.target.value)} placeholder="Custom tag..." style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "8px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box" }} />
                </div>
                <button onClick={doMark} disabled={!url || !title || isPending} style={{ width: "100%", padding: 12, background: url && title ? ACCENT : "#334155", color: "#000", border: "none", borderRadius: 8, cursor: url && title ? "pointer" : "not-allowed", fontWeight: 700, fontSize: 15 }}>
                  {isPending ? "Saving..." : isSuccess ? "✅ Bookmarked!" : "🔖 Save Bookmark"}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
