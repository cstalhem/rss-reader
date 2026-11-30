"use client";

import { useFeeds } from "@/hooks/useFeeds";
import type { Feed } from "@/lib/types";

import { formatServerDate } from "../../dates";
import { useAddFeedDraft } from "../../use-add-feed-draft";
import { ModernMasthead } from "./masthead";

const FETCHED_DATE = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

function FeedRow({ feed }: { feed: Feed }) {
  const fetched = formatServerDate(feed.last_fetched_at, FETCHED_DATE);
  return (
    <li className="me-feed">
      <div>
        <h3 className="me-headline">{feed.title}</h3>
        <p className="me-feed-address">{feed.url}</p>
      </div>
      <p className="me-meta">
        <span className="me-source">{feed.folder_name ?? "Unfiled"}</span>
        {feed.is_aggregator && <span>Aggregator</span>}
        <span>{feed.unread_count} unread</span>
        <span>{fetched ? `Fetched ${fetched}` : "Not yet fetched"}</span>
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
      className="me-form"
      aria-labelledby="me-add-feed"
      onSubmit={keepOnThePage}
    >
      <h2 id="me-add-feed" className="me-form-title">
        Add a feed
      </h2>

      <label className="me-field">
        <span className="me-label">Feed address</span>
        <input
          className="me-input"
          type="url"
          placeholder="https://example.com/feed.xml"
          value={url}
          onChange={(event) => setUrl(event.target.value)}
        />
      </label>

      <label className="me-field">
        <span className="me-label">Folder</span>
        <select
          className="me-input me-select"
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

      <div className="me-field me-field-row">
        <span id="me-aggregator" className="me-label">
          Aggregator feed
        </span>
        <button
          type="button"
          role="switch"
          className="me-switch"
          aria-checked={isAggregator}
          aria-labelledby="me-aggregator"
          onClick={() => setIsAggregator(!isAggregator)}
        />
      </div>

      <button type="submit" className="me-button">
        Add feed
      </button>
      <p className="me-form-note">A mock: nothing is saved.</p>
    </form>
  );
}

export function ModernFeeds() {
  const { data: feeds = [], isPending, isError } = useFeeds();

  return (
    <div className="me-page">
      <ModernMasthead>
        {!isPending && !isError && (
          <>
            {feeds.length} {feeds.length === 1 ? "source" : "sources"}
          </>
        )}
      </ModernMasthead>

      <main className="me-body">
        <h2 className="me-page-title">Sources</h2>
        {/* Uneven on a wide window: the list takes the broad column and the
            form stands in a narrow one beside it. */}
        <div className="me-feeds">
          <section aria-label="Feed list">
            {isPending && <p className="me-status">Loading the sources…</p>}
            {isError && (
              <p className="me-status">The sources could not be loaded.</p>
            )}
            {!isPending && !isError && feeds.length === 0 && (
              <p className="me-status">No sources yet.</p>
            )}
            {feeds.length > 0 && (
              <ul>
                {feeds.map((feed) => (
                  <FeedRow key={feed.id} feed={feed} />
                ))}
              </ul>
            )}
          </section>
          <AddFeedForm />
        </div>
      </main>
    </div>
  );
}
