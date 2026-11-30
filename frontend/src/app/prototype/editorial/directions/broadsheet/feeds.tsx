"use client";

import { useFeeds } from "@/hooks/useFeeds";
import type { Feed } from "@/lib/types";

import { formatServerDate } from "../../dates";
import { useAddFeedDraft } from "../../use-add-feed-draft";

const FETCHED_DATE = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

function FeedEntry({ feed }: { feed: Feed }) {
  // "Nov 30, 8:32 AM".
  const fetched = formatServerDate(feed.last_fetched_at, FETCHED_DATE);
  return (
    <li className="bs-feed">
      <p className="bs-kicker">
        {feed.folder_name ?? "Unfiled"}
        {feed.is_aggregator && " · Aggregator"}
      </p>
      <h2 className="bs-headline">{feed.title}</h2>
      <p className="bs-feed-address">{feed.url}</p>
      <p className="bs-byline">
        {feed.unread_count} unread ·{" "}
        {fetched ? `Fetched ${fetched}` : "Not yet fetched"}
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
      className="bs-form"
      aria-labelledby="bs-add-feed"
      onSubmit={keepOnThePage}
    >
      <h2 id="bs-add-feed" className="bs-form-title">
        Add a feed
      </h2>

      <label className="bs-field">
        <span className="bs-label">Feed address</span>
        <input
          className="bs-input"
          type="url"
          placeholder="https://example.com/feed.xml"
          value={url}
          onChange={(event) => setUrl(event.target.value)}
        />
      </label>

      <label className="bs-field">
        <span className="bs-label">Folder</span>
        <select
          className="bs-input bs-select"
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

      <div className="bs-field bs-field-row">
        <span id="bs-aggregator" className="bs-label">
          Aggregator feed
        </span>
        <button
          type="button"
          role="switch"
          className="bs-switch"
          aria-checked={isAggregator}
          aria-labelledby="bs-aggregator"
          onClick={() => setIsAggregator(!isAggregator)}
        />
      </div>

      <button type="submit" className="bs-button">
        Add feed
      </button>
      <p className="bs-form-note">A mock: nothing is saved.</p>
    </form>
  );
}

export function BroadsheetFeeds() {
  const { data: feeds = [], isPending, isError } = useFeeds();

  return (
    <div className="bs-page">
      <header className="bs-masthead">
        <h1 className="bs-nameplate">The Daily Reader</h1>
        <p className="bs-folio">
          <span>Feeds</span>
          {!isPending && !isError && (
            <span>
              {feeds.length} {feeds.length === 1 ? "source" : "sources"}
            </span>
          )}
        </p>
      </header>

      <main className="bs-feeds">
        <section aria-label="Feed list">
          {isPending && <p className="bs-status">Gathering the sources…</p>}
          {isError && (
            <p className="bs-status">The sources could not be loaded.</p>
          )}
          {!isPending && !isError && feeds.length === 0 && (
            <p className="bs-status">No sources yet.</p>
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
