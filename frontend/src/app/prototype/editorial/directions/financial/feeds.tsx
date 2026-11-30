"use client";

import { useFeeds } from "@/hooks/useFeeds";
import type { Feed } from "@/lib/types";

import { formatServerDate } from "../../dates";
import { useAddFeedDraft } from "../../use-add-feed-draft";
import { FinancialMasthead } from "./masthead";
import { intoSections } from "./sections";

const FETCHED_DATE = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

/** One line of the register: the source, then its figures in columns. */
function FeedRow({ feed }: { feed: Feed }) {
  const fetched = formatServerDate(feed.last_fetched_at, FETCHED_DATE);
  return (
    <li className="fd-feed">
      <div className="fd-feed-name">
        <h3 className="fd-headline">{feed.title}</h3>
        <p className="fd-feed-address">{feed.url}</p>
      </div>
      <p className="fd-feed-kind">
        {feed.is_aggregator ? "Aggregator" : "Publication"}
      </p>
      <p className="fd-feed-fetched">{fetched ?? "Not yet fetched"}</p>
      <p className="fd-feed-unread">
        {feed.unread_count} <span className="fd-feed-unit">unread</span>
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
      className="fd-section fd-form"
      aria-labelledby="fd-add-feed"
      onSubmit={keepOnThePage}
    >
      <div className="fd-section-head">
        <h2 id="fd-add-feed" className="fd-section-name">
          Add a feed
        </h2>
        <p className="fd-section-count">A mock: nothing is saved.</p>
      </div>

      <div className="fd-fields">
        <label className="fd-field fd-field-wide">
          <span className="fd-label">Feed address</span>
          <input
            className="fd-input"
            type="url"
            placeholder="https://example.com/feed.xml"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
          />
        </label>

        <label className="fd-field">
          <span className="fd-label">Folder</span>
          <select
            className="fd-input fd-select"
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

        <div className="fd-field fd-field-row">
          <span id="fd-aggregator" className="fd-label">
            Aggregator feed
          </span>
          <button
            type="button"
            role="switch"
            className="fd-switch"
            aria-checked={isAggregator}
            aria-labelledby="fd-aggregator"
            onClick={() => setIsAggregator(!isAggregator)}
          />
        </div>

        <div className="fd-form-foot">
          <button type="submit" className="fd-button">
            Add feed
          </button>
        </div>
      </div>
    </form>
  );
}

export function FinancialFeeds() {
  const { data: feeds = [], isPending, isError } = useFeeds();
  // A folder is a section of the register, as a source is one of the edition.
  const sections = intoSections(
    feeds,
    ({ folder_name }) => folder_name ?? "Unfiled",
  );
  const unread = feeds.reduce((sum, feed) => sum + feed.unread_count, 0);

  return (
    <div className="fd-page">
      <FinancialMasthead edition="The register of sources">
        {!isPending && !isError && (
          <p className="fd-index">
            <span>
              Sources <span className="fd-count">{feeds.length}</span>
            </span>
            <span>
              Folders <span className="fd-count">{sections.length}</span>
            </span>
            <span>
              Unread <span className="fd-count">{unread}</span>
            </span>
          </p>
        )}
      </FinancialMasthead>

      <main className="fd-body">
        {isPending && <p className="fd-status">Compiling the register…</p>}
        {isError && (
          <p className="fd-status">The register could not be loaded.</p>
        )}
        {!isPending && !isError && feeds.length === 0 && (
          <p className="fd-status">No sources yet.</p>
        )}
        {sections.map(({ name, items }) => (
          <section key={name} className="fd-section" aria-label={name}>
            <div className="fd-section-head">
              <h2 className="fd-section-name">{name}</h2>
              <p className="fd-section-count">
                {items.length} {items.length === 1 ? "source" : "sources"}
              </p>
            </div>
            <ul className="fd-register">
              {items.map((feed) => (
                <FeedRow key={feed.id} feed={feed} />
              ))}
            </ul>
          </section>
        ))}
        <AddFeedForm />
      </main>
    </div>
  );
}
