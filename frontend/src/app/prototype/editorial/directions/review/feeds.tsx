"use client";

import { useFeeds } from "@/hooks/useFeeds";
import type { Feed } from "@/lib/types";

import { formatServerDate } from "../../dates";
import { useAddFeedDraft } from "../../use-add-feed-draft";
import { ReviewRunningHead } from "./running-head";

const FETCHED_DATE = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "long",
  hour: "numeric",
  minute: "2-digit",
});

function FeedEntry({ feed }: { feed: Feed }) {
  const fetched = formatServerDate(feed.last_fetched_at, FETCHED_DATE);
  return (
    <li className="rv-piece">
      <div className="rv-piece-text">
        <p className="rv-source">
          {feed.folder_name ?? "Unfiled"}
          {feed.is_aggregator && <span className="rv-date"> · Aggregator</span>}
        </p>
        <h3 className="rv-title">{feed.title}</h3>
        <p className="rv-feed-address">{feed.url}</p>
      </div>
      {/* The feed's state is its margin note. */}
      <p className="rv-note">
        {feed.unread_count} unread,{" "}
        {fetched ? `fetched ${fetched}` : "not yet fetched"}
      </p>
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
      className="rv-form"
      aria-labelledby="rv-add-feed"
      onSubmit={keepOnThePage}
    >
      <h2 id="rv-add-feed" className="rv-page-title">
        Add a feed
      </h2>

      <div className="rv-fields">
        <label className="rv-field">
          <span className="rv-label">Feed address</span>
          <input
            className="rv-input"
            type="url"
            placeholder="https://example.com/feed.xml"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
          />
        </label>

        <label className="rv-field">
          <span className="rv-label">Folder</span>
          <select
            className="rv-input rv-select"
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

        <div className="rv-field rv-field-row">
          <span id="rv-aggregator" className="rv-label">
            Aggregator feed
          </span>
          <button
            type="button"
            role="switch"
            className="rv-switch"
            aria-checked={isAggregator}
            aria-labelledby="rv-aggregator"
            onClick={() => setIsAggregator(!isAggregator)}
          />
        </div>

        <div className="rv-form-foot">
          <button type="submit" className="rv-button">
            Add feed
          </button>
          <p className="rv-form-note">A mock: nothing is saved.</p>
        </div>
      </div>
    </form>
  );
}

export function ReviewFeeds() {
  const { data: feeds = [], isPending, isError } = useFeeds();

  return (
    <div className="rv-page">
      <ReviewRunningHead>
        {!isPending && !isError && (
          <>
            {feeds.length} {feeds.length === 1 ? "source" : "sources"}
          </>
        )}
      </ReviewRunningHead>

      <main className="rv-body">
        <section aria-label="Feed list">
          <h2 className="rv-page-title">Sources</h2>
          {isPending && <p className="rv-status">Reading the sources…</p>}
          {isError && (
            <p className="rv-status">The sources could not be loaded.</p>
          )}
          {!isPending && !isError && feeds.length === 0 && (
            <p className="rv-status">No sources yet.</p>
          )}
          {feeds.length > 0 && (
            <ul>
              {feeds.map((feed) => (
                <FeedEntry key={feed.id} feed={feed} />
              ))}
            </ul>
          )}
        </section>
        <AddFeedForm />
      </main>
    </div>
  );
}
