"use client";

import { useFeeds } from "@/hooks/useFeeds";
import type { Feed } from "@/lib/types";

import { formatServerDate } from "../../dates";
import { useAddFeedDraft } from "../../use-add-feed-draft";
import { MagazineMasthead } from "./masthead";

const FETCHED_DATE = new Intl.DateTimeFormat("en-US", {
  month: "long",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

function FeedEntry({ feed }: { feed: Feed }) {
  const fetched = formatServerDate(feed.last_fetched_at, FETCHED_DATE);
  return (
    <li className="mg-entry">
      <p className="mg-meta">
        <span className="mg-source">{feed.folder_name ?? "Unfiled"}</span>
        {feed.is_aggregator && <span className="mg-date">Aggregator</span>}
      </p>
      <div className="mg-entry-text">
        <h3 className="mg-title">{feed.title}</h3>
        <p className="mg-feed-address">{feed.url}</p>
        <p className="mg-feed-state">
          {feed.unread_count} unread,{" "}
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
      className="mg-form"
      aria-labelledby="mg-add-feed"
      onSubmit={keepOnThePage}
    >
      <h2 id="mg-add-feed" className="mg-section">
        Add a feed
      </h2>

      <div className="mg-fields">
        <label className="mg-field">
          <span className="mg-label">Feed address</span>
          <input
            className="mg-input"
            type="url"
            placeholder="https://example.com/feed.xml"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
          />
        </label>

        <label className="mg-field">
          <span className="mg-label">Folder</span>
          <select
            className="mg-input mg-select"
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

        <div className="mg-field mg-field-row">
          <span id="mg-aggregator" className="mg-label">
            Aggregator feed
          </span>
          <button
            type="button"
            role="switch"
            className="mg-switch"
            aria-checked={isAggregator}
            aria-labelledby="mg-aggregator"
            onClick={() => setIsAggregator(!isAggregator)}
          />
        </div>

        <div className="mg-form-foot">
          <button type="submit" className="mg-button">
            Add feed
          </button>
          <p className="mg-form-note">A mock: nothing is saved.</p>
        </div>
      </div>
    </form>
  );
}

export function MagazineFeeds() {
  const { data: feeds = [], isPending, isError } = useFeeds();

  return (
    <div className="mg-page">
      <MagazineMasthead>
        {!isPending && !isError && (
          <>
            {feeds.length} {feeds.length === 1 ? "source" : "sources"}
          </>
        )}
      </MagazineMasthead>

      <main className="mg-body">
        <section aria-label="Feed list">
          <h2 className="mg-page-title">The sources</h2>
          {isPending && <p className="mg-status">Gathering the sources…</p>}
          {isError && (
            <p className="mg-status">The sources could not be loaded.</p>
          )}
          {!isPending && !isError && feeds.length === 0 && (
            <p className="mg-status">No sources yet.</p>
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
