import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BackArrowIcon } from '../constants';

interface AudioPageProps {
  onBack: () => void;
}

type Track =
  | { id: number; title: string; kind: 'audio'; src: string }
  | { id: number; title: string; kind: 'embed'; embedSrc: string; pageUrl?: string };

const STORAGE_KEY = 'audioTracks.v2';

// --- ユーティリティ（文字列のbase64エンコード/デコード：日本語対応） ---
function b64encodeUtf8(str: string): string {
  return btoa(unescape(encodeURIComponent(str)));
}
function b64decodeUtf8(b64: string): string {
  return decodeURIComponent(escape(atob(b64)));
}

// --- localStorage が使えるか安全に判定 ---
function storageAvailable(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const k = '__test_storage__';
    window.localStorage.setItem(k, '1');
    window.localStorage.removeItem(k);
    return true;
  } catch {
    return false;
  }
}

const defaultTracks: Track[] = [
  { id: 1, title: "Track 1: Basic Greetings", kind: 'audio', src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3" },
  { id: 2, title: "Track 2: At the Restaurant", kind: 'audio', src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3" },
  { id: 3, title: "Track 3: Asking for Directions", kind: 'audio', src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3" },
];

const AudioPage: React.FC<AudioPageProps> = ({ onBack }) => {
  const canUseStorage = useMemo(() => storageAvailable(), []);
  const [tracks, setTracks] = useState<Track[]>(defaultTracks);
  const [input, setInput] = useState('');
  const [nextId, setNextId] = useState(100);
  const [savedAt, setSavedAt] = useState<string | null>(null);

  // audio element refs: track.id -> <audio>
  const audioRefs = useRef<Record<number, HTMLAudioElement | null>>({});
  const [playingId, setPlayingId] = useState<number | null>(null);

  // --- 初期ロード：共有リンク ?data=... があれば優先。なければ localStorage から復元 ---
  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        const data = params.get('data');
        if (data) {
          const parsed = JSON.parse(b64decodeUtf8(data)) as Track[];
          if (Array.isArray(parsed) && parsed.length >= 0) {
            setTracks(parsed);
            const maxId = parsed.reduce((m, t) => Math.max(m, t.id), 0);
            setNextId(maxId + 1);
            return; // ここで終了（共有リンク優先）
          }
        }
      }
    } catch {
      // 共有リンクの読み込み失敗は無視
    }

    if (canUseStorage) {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Track[];
          if (Array.isArray(parsed) && parsed.length >= 0) {
            setTracks(parsed);
            const maxId = parsed.reduce((m, t) => Math.max(m, t.id), 0);
            setNextId(maxId + 1);
          }
        }
      } catch {
        // 破損していたら無視
      }
    }
  }, [canUseStorage]);

  // --- 自動保存（localStorage が使える時だけ） ---
  useEffect(() => {
    if (!canUseStorage) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tracks));
      setSavedAt(new Date().toLocaleTimeString());
    } catch {
      // 埋め込み等で失敗する場合あり
    }
  }, [tracks, canUseStorage]);

  // --- 手動保存 ---
  function handleSave() {
    if (!canUseStorage) {
      alert('この表示環境ではブラウザ保存が制限されています。右上の「エクスポート」または「共有リンク」を使って保存してください。');
      return;
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tracks));
      setSavedAt(new Date().toLocaleTimeString());
      alert('保存しました！');
    } catch {
      alert('保存に失敗しました…（ブラウザや埋め込みの制限が原因の可能性があります）');
    }
  }

  // --- すべて削除 ---
  function handleClear() {
    if (!confirm('保存済みのリストを全部削除します。よろしいですか？')) return;
    setTracks([]);
    setNextId(100);
    try { if (canUseStorage) localStorage.removeItem(STORAGE_KEY); } catch {}
  }

  // --- エクスポート（JSONダウンロード） ---
  function handleExport() {
    try {
      const blob = new Blob([JSON.stringify(tracks, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'audioTracks.json';
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      alert('エクスポートに失敗しました');
    }
  }

  // --- インポート（JSON を読み込む） ---
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  function handleImportClick() {
    fileInputRef.current?.click();
  }
  function handleImportChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Track[];
        if (!Array.isArray(parsed)) throw new Error('invalid');
        setTracks(parsed);
        const maxId = parsed.reduce((m, t) => Math.max(m, t.id), 0);
        setNextId(maxId + 1);
        alert('インポートしました！');
      } catch {
        alert('JSONの形式が正しくありません');
      }
    };
    reader.readAsText(f);
    e.currentTarget.value = ''; // 同じファイルの再選択に備える
  }

  // --- 共有リンク作成（URLに埋め込む） ---
  function handleShareLink() {
    try {
      if (typeof window === 'undefined') return;
      const base = `${window.location.origin}${window.location.pathname}`;
      const encoded = b64encodeUtf8(JSON.stringify(tracks));
      const share = `${base}?data=${encoded}`;
      navigator.clipboard?.writeText(share);
      alert('共有リンクをクリップボードにコピーしました！\n（ブラウザのURL欄に貼って開けば、その内容で表示されます）');
    } catch {
      alert('共有リンクの作成に失敗しました');
    }
  }

  // --- 入力文字列から Vocaroo / 直接音声URL を判定 ---
  function parseVocaroo(inputText: string): (Track & Partial<{ pageUrl: string }>) | null {
    // 1) iframe の src="..." を抽出
    const srcMatch = inputText.match(/src=(?:"|')([^"']+)(?:"|')/i);
    if (srcMatch) {
      return { id: -1, title: 'embed', kind: 'embed', embedSrc: srcMatch[1].trim() };
    }
    // 2) voca.ro / vocaroo.com の URL から ID
    const idMatch = inputText.match(/(?:vocaroo\.com\/(?:embed\/)?|voca\.ro\/)([A-Za-z0-9]+)/i);
    if (idMatch) {
      const id = idMatch[1];
      const embedSrc = `https://vocaroo.com/embed/${id}?autoplay=0`;
      const pageUrl = `https://voca.ro/${id}`;
      return { id: -1, title: `Vocaroo ${id}`, kind: 'embed', embedSrc, pageUrl };
    }
    // 3) 直接 mp3/ogg/wav/m4a
    const audioMatch = inputText.match(/https?:\/\/\S+\.(mp3|ogg|wav|m4a)(\?\S*)?/i);
    if (audioMatch) {
      return { id: -1, title: 'external-audio', kind: 'audio', src: audioMatch[0] };
    }
    return null;
  }

  function handleAdd() {
    const raw = input.trim();
    if (!raw) return;
    const parsed = parseVocaroo(raw);
    if (!parsed) {
      // 判別できないURL→一旦 audio として追加（CORS で再生不可の可能性あり）
      const fallback: Track = { id: nextId, title: `External link ${nextId}`, kind: 'audio', src: raw };
      setTracks(t => [...t, fallback]);
      setNextId(n => n + 1);
      setInput('');
      return;
    }
    if (parsed.kind === 'embed') {
      const newTrack: Track = {
        id: nextId,
        title: parsed.title || `Vocaroo ${nextId}`,
        kind: 'embed',
        embedSrc: (parsed as any).embedSrc,
        pageUrl: (parsed as any).pageUrl,
      };
      setTracks(t => [...t, newTrack]);
    } else {
      const newTrack: Track = {
        id: nextId,
        title: parsed.title || `External audio ${nextId}`,
        kind: 'audio',
        src: (parsed as any).src,
      };
      setTracks(t => [...t, newTrack]);
    }
    setNextId(n => n + 1);
    setInput('');
  }

  function handleRemove(id: number) {
    const a = audioRefs.current[id];
    if (a) { try { a.pause(); a.currentTime = 0; } catch {} }
    setTracks(t => t.filter(x => x.id !== id));
    if (playingId === id) setPlayingId(null);
  }

  // --- プレーヤー制御（<audio>トラックのみ） ---
  const play = async (id: number) => {
    const a = audioRefs.current[id];
    if (!a) return;
    try {
      await a.play();
      setPlayingId(id);
    } catch {
      alert('自動再生がブロックされました。再生ボタンを押してください。');
    }
  };
  const pause = (id: number) => {
    const a = audioRefs.current[id];
    if (!a) return;
    a.pause();
    if (playingId === id) setPlayingId(null);
  };
  const stop = (id: number) => {
    const a = audioRefs.current[id];
    if (!a) return;
    a.pause();
    try { a.currentTime = 0; } catch {}
    if (playingId === id) setPlayingId(null);
  };
  const seekBy = (id: number, deltaSeconds: number) => {
    const a = audioRefs.current[id];
    if (!a) return;
    try {
      let t = a.currentTime + deltaSeconds;
      if (t < 0) t = 0;
      const dur = a.duration;
      if (!isNaN(dur)) t = Math.min(t, dur);
      a.currentTime = t;
    } catch {}
  };
  const onEnded = (id: number) => {
    if (playingId === id) setPlayingId(null);
  };

  // --- 埋め込み環境向けのヒント（新しいタブで開く） ---
  function openInNewTab() {
    if (typeof window !== 'undefined') window.open(window.location.href, '_blank');
  }

  return (
    <div className="max-w-4xl mx-auto">
      <button
        onClick={onBack}
        className="inline-flex items-center px-4 py-2 bg-slate-200 text-slate-700 font-semibold rounded-lg hover:bg-slate-300 transition-colors duration-200 mb-8 shadow-sm"
      >
        {BackArrowIcon}
        Back to Home
      </button>

      <div className="bg-white p-8 rounded-xl shadow-lg">
        {!canUseStorage && (
          <div className="mb-4 p-3 rounded bg-amber-50 text-amber-800 text-sm border border-amber-200">
            この表示ではブラウザ保存（localStorage）が <b>制限</b> されています（埋め込み/プレビューなど）。
            右上の <b>「エクスポート」</b> または <b>「共有リンク」</b> を使って保存してください。
            もしくは <button onClick={openInNewTab} className="underline">新しいタブで開く</button> と保存できる場合があります。
          </div>
        )}

        <div className="flex items-center justify-between mb-4">
          <h2 className="text-3xl font-bold text-slate-900">Audio Materials</h2>
          <div className="flex items-center gap-2">
            <button onClick={handleSave} className="px-3 py-2 text-sm bg-slate-800 text-white rounded">保存</button>
            <button onClick={handleExport} className="px-3 py-2 text-sm bg-slate-100 text-slate-900 rounded border">エクスポート</button>
            <button onClick={handleImportClick} className="px-3 py-2 text-sm bg-slate-100 text-slate-900 rounded border">インポート</button>
            <input ref={fileInputRef} type="file" accept="application/json" onChange={handleImportChange} className="hidden" />
            <button onClick={handleShareLink} className="px-3 py-2 text-sm bg-slate-100 text-slate-900 rounded border">共有リンク</button>
            <button onClick={handleClear} className="px-3 py-2 text-sm bg-red-50 text-red-700 rounded border border-red-200">全部消す</button>
          </div>
        </div>
        <p className="text-xs text-slate-500 mb-6">
          {canUseStorage ? '※ 自動保存されています。' : '※ この環境では自動保存できません。エクスポートや共有リンクをご利用ください。'}
          {savedAt ? ` 最終保存: ${savedAt}` : ''}
        </p>

        <div className="mb-6">
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Vocaroo の iframe HTML / voca.ro の URL / mp3 の URL を貼ってください
          </label>
          <div className="flex gap-2">
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="例: <iframe src='https://vocaroo.com/embed/1bY3EMrkh9Hw?autoplay=0'></iframe> または https://voca.ro/1bY3EMrkh9Hw"
              className="flex-1 border p-2 rounded"
            />
            <button onClick={handleAdd} className="px-4 py-2 bg-slate-800 text-white rounded">追加</button>
          </div>
          <p className="text-xs text-slate-500 mt-2">
            ※ iframe 埋め込みが最も確実。mp3直リンクは CORS の影響で再生できない場合があります。
          </p>
        </div>

        <div className="space-y-6">
          {tracks.map(track => (
            <div key={track.id} className="p-4 border rounded-lg bg-slate-50 relative">
              <div className="flex justify-between items-start">
                <h3 className="text-xl font-semibold text-slate-800 mb-3">{track.title}</h3>
                <button onClick={() => handleRemove(track.id)} className="text-sm text-red-600 hover:underline">削除</button>
              </div>

              {track.kind === 'audio' && (
                <div className="space-y-2">
                  <audio
                    ref={el => { audioRefs.current[track.id] = el; }}
                    src={track.src}
                    onEnded={() => onEnded(track.id)}
                    className="w-full"
                    controls={false}
                  />
                  <div className="flex items-center gap-2">
                    <button onClick={() => play(track.id)} className="px-3 py-1 bg-green-600 text-white rounded text-sm">再生</button>
                    <button onClick={() => pause(track.id)} className="px-3 py-1 bg-yellow-400 text-black rounded text-sm">一時停止</button>
                    <button onClick={() => stop(track.id)} className="px-3 py-1 bg-gray-200 text-black rounded text-sm">停止</button>
                    <button onClick={() => seekBy(track.id, -3)} className="px-3 py-1 bg-slate-100 text-black rounded text-sm">◀︎ 3秒戻し</button>
                    <button onClick={() => seekBy(track.id, 3)} className="px-3 py-1 bg-slate-100 text-black rounded text-sm">3秒送り ▶︎</button>
                    <span className="text-sm text-slate-600 ml-2">{playingId === track.id ? '再生中' : '停止'}</span>
                  </div>
                </div>
              )}

              {track.kind === 'embed' && (
                <div>
                  <div style={{ width: '100%', maxWidth: 640 }}>
                    <iframe
                      title={`vocaroo-${track.id}`}
                      src={track.embedSrc}
                      width="100%"
                      height={96}
                      frameBorder={0}
                      allow="autoplay"
                      sandbox="allow-same-origin allow-scripts allow-popups allow-forms"
                    />
                  </div>
                  <p className="text-xs text-slate-500 mt-2">
                    注: これは外部サイトの iframe です。上のカスタム操作は使えません。iframe 内の再生ボタンで操作してください。
                  </p>
                  {track.pageUrl && (
                    <div className="mt-2">
                      <a href={track.pageUrl} target="_blank" rel="noreferrer" className="text-sm text-slate-600 underline">
                        Vocarooページを開く
                      </a>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AudioPage;
