"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { Star, BadgeCheck, ThumbsUp, ImagePlus, X } from "lucide-react";
import { StarRating } from "@/components/store/star-rating";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { finalizeReviewPhotos, submitReview, toggleHelpfulVote } from "@/lib/reviews/actions";
import { MAX_REVIEW_PHOTOS, REVIEW_MEDIA_BUCKET, REVIEW_PHOTO_TYPES, validateReviewPhotos } from "@/lib/reviews/media";
import { sortReviews, summarize, type ReviewSort, type ReviewView } from "@/lib/reviews/types";
import { LK_TIME_ZONE } from "@/lib/format/date";

type Picked = { file: File; preview: string };

export function ReviewsSection({ productId, slug, reviews }: { productId: string; slug: string; reviews: ReviewView[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [hover, setHover] = useState(0);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [photos, setPhotos] = useState<Picked[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [sort, setSort] = useState<ReviewSort>("helpful");
  const [votes, setVotes] = useState<Record<string, { voted: boolean; helpful: number }>>({});
  const [voteMsg, setVoteMsg] = useState<{ id: string; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const photosRef = useRef(photos);
  useEffect(() => { photosRef.current = photos; }, [photos]);

  // Free preview object URLs when the section unmounts.
  useEffect(() => () => photosRef.current.forEach((p) => URL.revokeObjectURL(p.preview)), []);

  const s = summarize(reviews);
  const list = sortReviews(reviews, sort);

  function pick(files: FileList | null) {
    if (!files?.length) return;
    const next = [...photos.map((p) => p.file), ...Array.from(files)];
    const problem = validateReviewPhotos(next);
    if (problem) { setMsg(problem); return; }
    setMsg(null);
    setPhotos([...photos, ...Array.from(files).map((file) => ({ file, preview: URL.createObjectURL(file) }))]);
  }

  function unpick(i: number) {
    URL.revokeObjectURL(photos[i].preview);
    setPhotos(photos.filter((_, k) => k !== i));
  }

  function resetForm() {
    photos.forEach((p) => URL.revokeObjectURL(p.preview));
    setPhotos([]); setTitle(""); setBody(""); setRating(5);
  }

  function submit() {
    setMsg(null);
    start(async () => {
      const files = photos.map((p) => p.file);
      const res = await submitReview({ productId, slug, rating, title, body, photos: files.map((f) => ({ type: f.type, size: f.size })) });
      if (!res.ok) { setMsg(res.error ?? "Could not submit"); return; }
      let note = "Thanks! Your review is pending approval.";
      if (res.error) note = `${note} ${res.error}`;
      if (res.reviewId && res.uploads?.length) {
        const storage = createClient().storage.from(REVIEW_MEDIA_BUCKET);
        const sent = await Promise.all(res.uploads.map((u, i) =>
          storage.uploadToSignedUrl(u.path, u.token, files[i], { contentType: files[i].type }).then((x) => !x.error)));
        const fin = await finalizeReviewPhotos(res.reviewId, slug);
        const failed = sent.filter((ok) => !ok).length + (fin.rejected ?? 0);
        if (!fin.ok) note = `${note} Photos couldn’t be attached: ${fin.error}`;
        else if (failed > 0) note = `${note} ${failed} photo${failed === 1 ? "" : "s"} couldn’t be attached.`;
        else note = `${note} Your photo${fin.saved === 1 ? " is" : "s are"} reviewed with it.`;
      }
      resetForm(); setDone(note); setOpen(false); router.refresh();
    });
  }

  function vote(r: ReviewView) {
    setVoteMsg(null);
    start(async () => {
      const res = await toggleHelpfulVote(r.id, slug);
      if (res.ok) setVotes((v) => ({ ...v, [r.id]: { voted: Boolean(res.voted), helpful: res.helpful ?? 0 } }));
      else setVoteMsg({ id: r.id, text: res.error ?? "Could not save your vote" });
    });
  }

  return (
    <section className="mt-20">
      <h2 className="font-display text-2xl font-semibold">Ratings & reviews</h2>

      <div className="mt-6 grid gap-8 md:grid-cols-[260px_1fr]">
        {/* Summary */}
        <div className="rounded-2xl border border-line p-6">
          {s.count > 0 ? (
            <>
              <div className="flex items-end gap-2">
                <span className="font-display text-4xl font-semibold">{s.average.toFixed(1)}</span>
                <span className="pb-1 text-sm text-ink-soft">/ 5</span>
              </div>
              <StarRating value={s.average} size={18} className="mt-1" />
              <p className="mt-1 text-sm text-ink-soft">{s.count} review{s.count === 1 ? "" : "s"}</p>
              <div className="mt-4 space-y-1.5">
                {([5, 4, 3, 2, 1] as const).map((star) => {
                  const n = s.distribution[star];
                  const pct = s.count ? (n / s.count) * 100 : 0;
                  return (
                    <div key={star} className="flex items-center gap-2 text-xs">
                      <span className="flex w-6 items-center gap-0.5 text-ink-soft">{star}<Star className="h-3 w-3 fill-gold text-gold" /></span>
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-paper-2"><div className="h-full rounded-full bg-gold" style={{ width: `${pct}%` }} /></div>
                      <span className="w-5 text-right text-ink-soft">{n}</span>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <p className="text-sm text-ink-soft">No reviews yet. Be the first to share your thoughts.</p>
          )}
          <Button variant="outline" className="mt-5 w-full" onClick={() => { setOpen((v) => !v); setDone(null); }}>Write a review</Button>
          {done && <p className="mt-3 text-sm text-mint">{done}</p>}
        </div>

        {/* Form + list */}
        <div className="min-w-0">
          <AnimatePresence>
            {open && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="mb-6 overflow-hidden rounded-2xl border border-line p-6">
                <p className="mb-2 text-sm font-medium">Your rating</p>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button key={n} onMouseEnter={() => setHover(n)} onMouseLeave={() => setHover(0)} onClick={() => setRating(n)} aria-label={`${n} stars`}>
                      <Star className={`h-7 w-7 ${(hover || rating) >= n ? "fill-gold text-gold" : "text-line"}`} />
                    </button>
                  ))}
                </div>
                <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title (optional)" className="mt-4 h-11 w-full rounded-xl border border-line bg-paper px-3" />
                <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={4} placeholder="What did you think?" className="mt-3 w-full rounded-xl border border-line bg-paper p-3" />

                <div className="mt-3">
                  <p className="text-sm font-medium">Photos <span className="font-normal text-ink-soft">(optional · up to {MAX_REVIEW_PHOTOS} · JPEG, PNG or WebP · 5 MB each)</span></p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {photos.map((p, i) => (
                      <div key={p.preview} className="relative h-20 w-20 overflow-hidden rounded-xl border border-line">
                        <Image src={p.preview} alt={`Photo ${i + 1}`} fill unoptimized className="object-cover" />
                        <button type="button" onClick={() => unpick(i)} aria-label={`Remove photo ${i + 1}`} className="absolute right-1 top-1 rounded-full bg-ink/70 p-0.5 text-paper">
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                    {photos.length < MAX_REVIEW_PHOTOS && (
                      <button type="button" onClick={() => fileRef.current?.click()} className="flex h-20 w-20 flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-line text-xs text-ink-soft hover:text-ink">
                        <ImagePlus className="h-5 w-5" /> Add photo
                      </button>
                    )}
                  </div>
                  <input ref={fileRef} type="file" accept={REVIEW_PHOTO_TYPES.join(",")} multiple hidden
                    onChange={(e) => { pick(e.target.files); e.target.value = ""; }} />
                  <p className="mt-1.5 text-xs text-ink-soft">Photos are checked along with your review before they appear.</p>
                </div>

                {msg && <p className="mt-2 text-sm text-accent" role="alert">{msg}</p>}
                <div className="mt-3 flex gap-2"><Button onClick={submit} disabled={pending}>{pending ? "Submitting…" : "Submit review"}</Button><Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button></div>
              </motion.div>
            )}
          </AnimatePresence>

          {reviews.length > 1 && (
            <div className="mb-4 flex items-center justify-end gap-2 text-sm">
              <label htmlFor="review-sort" className="text-ink-soft">Sort by</label>
              <select id="review-sort" value={sort} onChange={(e) => setSort(e.target.value as ReviewSort)} className="h-9 rounded-lg border border-line bg-paper px-2">
                <option value="helpful">Most helpful</option>
                <option value="recent">Newest</option>
              </select>
            </div>
          )}

          <ul className="space-y-5">
            {list.map((r) => {
              const v = votes[r.id] ?? { voted: Boolean(r.votedByMe), helpful: r.helpful };
              return (
                <li key={r.id} className="border-b border-line pb-5 last:border-0">
                  <div className="flex items-center gap-2">
                    <StarRating value={r.rating} />
                    {r.title && <span className="font-medium">{r.title}</span>}
                  </div>
                  <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-ink-soft">
                    {r.author}
                    {r.verified && <span className="inline-flex items-center gap-0.5 text-mint"><BadgeCheck className="h-3.5 w-3.5" /> Verified buyer</span>}
                    · {new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: LK_TIME_ZONE }).format(new Date(r.created_at))}
                  </p>
                  {r.body && <p className="mt-2 text-sm text-ink-soft">{r.body}</p>}
                  {r.photos.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {r.photos.map((p, i) => (
                        <a key={p.url} href={p.url} target="_blank" rel="noopener noreferrer" className="relative block h-20 w-20 overflow-hidden rounded-xl border border-line" aria-label={`Open photo ${i + 1} from ${r.author}`}>
                          <Image src={p.url} alt={`Customer photo ${i + 1}`} fill unoptimized sizes="80px" className="object-cover" />
                        </a>
                      ))}
                    </div>
                  )}
                  <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-ink-soft">
                    {r.mine ? (
                      <span>{v.helpful} found this helpful</span>
                    ) : (
                      <button type="button" onClick={() => vote(r)} disabled={pending} aria-pressed={v.voted}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 transition-colors ${v.voted ? "border-mint bg-mint/10 text-mint" : "border-line hover:text-ink"}`}>
                        <ThumbsUp className={`h-3.5 w-3.5 ${v.voted ? "fill-current" : ""}`} /> Helpful{v.helpful > 0 ? ` (${v.helpful})` : ""}
                      </button>
                    )}
                    {voteMsg?.id === r.id && <span className="text-accent" role="alert">{voteMsg.text}</span>}
                  </div>
                </li>
              );
            })}
            {reviews.length === 0 && <li className="text-sm text-ink-soft">No reviews yet.</li>}
          </ul>
        </div>
      </div>
    </section>
  );
}
