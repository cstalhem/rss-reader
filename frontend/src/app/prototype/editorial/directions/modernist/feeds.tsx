"use client";

import { useFeeds } from "@/hooks/useFeeds";
import type { Feed } from "@/lib/types";

import { formatServerDate } from "../../dates";
import { useAddFeedDraft } from "../../use-add-feed-draft";
import { ModernistMasthead } from "./masthead";

const FETCHED_DATE = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

function FeedRow({ feed }: { feed: Feed }) {
  const fetched = formatServerDate(feed.last_fetched_at, FETCHED_DATE);
  return (
    <li className="mo-row mo-grid">
      <p className="mo-meta">
        <span className="mo-source">{feed.folder_name ?? "Unfiled"}</span>
        {feed.is_aggregator && <span className="mo-date">Aggregator</span>}
      </p>
      <div className="mo-row-text">
        <h3 className="mo-title">{feed.title}</h3>
        <p className="mo-feed-address">{feed.url}</p>
        <p className="mo-feed-state">
          {feed.unread_count} unread ·{" "}
          {fetched ? `fetched ${fetched}` : "not yet fetched"}
        </p>
      </div>
    </li>
  );
}

/** The add-feed form, to judge the direction's controls in use. */
function AddFeedForm() {
  const {
    folders,
    url,
    setUrl,
    folder,
    setFolder,
    isAggregator,
    setIsAggregator,
    keepOnThePage,
  } = useAddFeedDraft();

  return (
    <form
      className="mo-form mo-grid"
      aria-labelledby="mo-add-feed"
      onSubmit={keepOnThePage}
    >
      <h2 id="mo-add-feed" className="mo-form-title">
        Add a feed
      </h2>

      <div className="mo-fields">
        <label className="mo-field">
          <span className="mo-label">Feed address</span>
          <input
            className="mo-input"
            type="url"
            placeholder="https://example.com/feed.xml"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
          />
        </label>

        <label className="mo-field">
          <span className="mo-label">Folder</span>
          <select
            className="mo-input mo-select"
            value={folder}
            onChange={(event) => setFolder(event.target.value)}
          >
            <option value="">No folder</option>
            {folders.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>

        <div className="mo-field mo-field-row">
          <span id="mo-aggregator" className="mo-label">
            Aggregator feed
          </span>
          <button
            type="button"
            role="switch"
            className="mo-switch"
            aria-checked={isAggregator}
            aria-labelledby="mo-aggregator"
            onClick={() => setIsAggregator(!isAggregator)}
          />
        </div>

        <div className="mo-form-foot">
          <button type="submit" className="mo-button">
            Add feed
          </button>
          <p className="mo-form-note">A mock: nothing is saved.</p>
        </div>
      </div>
    </form>
  );
}

export function ModernistFeeds() {
  const { data: feeds = [], isPending, isError } = useFeeds();

  return (
    <div className="mo-page">
      <ModernistMasthead>
        {!isPending && !isError && (
          <>
            {feeds.length} {feeds.length === 1 ? "source" : "sources"}
          </>
        )}
      </ModernistMasthead>

      <main className="mo-body">
        <section className="mo-index" aria-label="Feed list">
          <div className="mo-grid">
            <h2 className="mo-page-title">Sources</h2>
          </div>
          {isPending && <p className="mo-status">Loading the sources.</p>}
          {isError && (
            <p className="mo-status">The sources could not be loaded.</p>
          )}
          {!isPending && !isError && feeds.length === 0 && (
            <p className="mo-status">No sources yet.</p>
          )}
          {feeds.length > 0 && (
            <ol className="mo-rows">
              {feeds.map((feed) => (
                <FeedRow key={feed.id} feed={feed} />
              ))}
            </ol>
          )}
        </section>
        <AddFeedForm />
      </main>
    </div>
  );
}
