"use client";

import { useFeeds } from "@/hooks/useFeeds";
import type { Feed } from "@/lib/types";

import { formatServerDate } from "../../dates";
import { useAddFeedDraft } from "../../use-add-feed-draft";

const FETCHED_DATE = new Intl.DateTimeFormat("en-US", {
  month: "long",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

/** One source, set as a bibliography sets a work: a run of text with a hanging indent. */
function SourceEntry({ feed }: { feed: Feed }) {
  const fetched = formatServerDate(feed.last_fetched_at, FETCHED_DATE);
  return (
    <li className="bk-source">
      <h3 className="bk-source-title">{feed.title}</h3>.{" "}
      <span className="bk-source-address">{feed.url}</span>.{" "}
      {feed.folder_name ?? "Unfiled"}
      {feed.is_aggregator && ", an aggregator"}. {feed.unread_count} unread,{" "}
      {fetched ? `fetched ${fetched}` : "not yet fetched"}.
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
      className="bk-form"
      aria-labelledby="bk-add-feed"
      onSubmit={keepOnThePage}
    >
      <h2 id="bk-add-feed" className="bk-part">
        Add a feed
      </h2>

      <label className="bk-field">
        <span className="bk-label">Feed address</span>
        <input
          className="bk-input"
          type="url"
          placeholder="https://example.com/feed.xml"
          value={url}
          onChange={(event) => setUrl(event.target.value)}
        />
      </label>

      <label className="bk-field">
        <span className="bk-label">Folder</span>
        <select
          className="bk-input bk-select"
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

      <div className="bk-field bk-field-row">
        <span id="bk-aggregator" className="bk-label">
          Aggregator feed
        </span>
        {/* The switch is its two answers, the chosen one in ink. */}
        <button
          type="button"
          role="switch"
          className="bk-switch"
          aria-checked={isAggregator}
          aria-labelledby="bk-aggregator"
          onClick={() => setIsAggregator(!isAggregator)}
        >
          <span className="bk-switch-off">No</span>
          <span className="bk-switch-on">Yes</span>
        </button>
      </div>

      <div className="bk-form-foot">
        <button type="submit" className="bk-button">
          Add feed
        </button>
        <p className="bk-form-note">A mock: nothing is saved.</p>
      </div>
    </form>
  );
}

export function BookFeeds() {
  const { data: feeds = [], isPending, isError } = useFeeds();

  return (
    <main className="bk-page">
      <div className="bk-leaf">
        <section aria-label="Feed list">
          <header className="bk-half-title">
            <h1 className="bk-book-title">Sources</h1>
            {!isPending && !isError && (
              <p className="bk-edition">
                {feeds.length} {feeds.length === 1 ? "feed" : "feeds"}
              </p>
            )}
          </header>
          {isPending && <p className="bk-status">Gathering the sources…</p>}
          {isError && (
            <p className="bk-status">The sources could not be loaded.</p>
          )}
          {!isPending && !isError && feeds.length === 0 && (
            <p className="bk-status">No sources yet.</p>
          )}
          {feeds.length > 0 && (
            <ul className="bk-sources">
              {feeds.map((feed) => (
                <SourceEntry key={feed.id} feed={feed} />
              ))}
            </ul>
          )}
        </section>
        <AddFeedForm />
      </div>
    </main>
  );
}
