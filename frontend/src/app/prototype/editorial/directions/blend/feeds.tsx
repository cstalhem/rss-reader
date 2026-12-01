"use client";

import { useFeeds } from "@/hooks/useFeeds";
import type { Feed } from "@/lib/types";

import { formatServerDate } from "../../dates";
import { useAddFeedDraft } from "../../use-add-feed-draft";
import { useIsSpread } from "../../use-spread";
import { intoSections } from "../financial/sections";
import { BlendMasthead } from "./masthead";

const FETCHED_DATE = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

function FeedRow({ feed }: { feed: Feed }) {
  // "Nov 30, 8:32 AM".
  const fetched = formatServerDate(feed.last_fetched_at, FETCHED_DATE);
  return (
    <li className="bl-feed">
      <div>
        <h3 className="bl-title">{feed.title}</h3>
        <p className="bl-feed-address">{feed.url}</p>
      </div>
      <p className="bl-meta">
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
      className="bl-form"
      aria-labelledby="bl-add-feed"
      onSubmit={keepOnThePage}
    >
      <h2 id="bl-add-feed" className="bl-form-title">
        Add a feed
      </h2>

      <label className="bl-field">
        <span className="bl-label">Feed address</span>
        <input
          className="bl-input"
          type="url"
          placeholder="https://example.com/feed.xml"
          value={url}
          onChange={(event) => setUrl(event.target.value)}
        />
      </label>

      <label className="bl-field">
        <span className="bl-label">Folder</span>
        <select
          className="bl-input bl-select"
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

      <div className="bl-field bl-field-row">
        <span id="bl-aggregator" className="bl-label">
          Aggregator feed
        </span>
        <button
          type="button"
          role="switch"
          className="bl-switch"
          aria-checked={isAggregator}
          aria-labelledby="bl-aggregator"
          onClick={() => setIsAggregator(!isAggregator)}
        />
      </div>

      <button type="submit" className="bl-button">
        Add feed
      </button>
      <p className="bl-form-note">A mock: nothing is saved.</p>
    </form>
  );
}

export function BlendFeeds() {
  const { data: feeds = [], isPending, isError } = useFeeds();
  const isWide = useIsSpread();
  const folders = intoSections(
    feeds,
    ({ folder_name }) => folder_name ?? "Unfiled",
  );

  return (
    <div className={isWide ? "bl-page bl-wide" : "bl-page"}>
      <BlendMasthead>
        <span>Feeds</span>
        {!isPending && !isError && (
          <span>
            {feeds.length} {feeds.length === 1 ? "source" : "sources"}
          </span>
        )}
      </BlendMasthead>

      {/* The form stands beside the list in a wide window, and after it in a
          narrow one, as in Broadsheet (#173 D6). */}
      <main className="bl-feeds">
        <div>
          {isPending && <p className="bl-status">Gathering the sources…</p>}
          {isError && (
            <p className="bl-status">The sources could not be loaded.</p>
          )}
          {!isPending && !isError && feeds.length === 0 && (
            <p className="bl-status">No sources yet.</p>
          )}
          {folders.map(({ name, items }) => (
            <section key={name} className="bl-folder" aria-label={name}>
              <h2 className="bl-folder-name">{name}</h2>
              <ul>
                {items.map((feed) => (
                  <FeedRow key={feed.id} feed={feed} />
                ))}
              </ul>
            </section>
          ))}
        </div>
        <AddFeedForm />
      </main>
    </div>
  );
}
