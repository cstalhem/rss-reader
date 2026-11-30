"use client";

import { useState, type FormEvent } from "react";

import { useFeedFolders } from "@/hooks/useFeedFolders";

/**
 * The state behind a direction's add-feed form, which is there to judge the
 * direction's controls in use. It keeps what is entered on the page and sends
 * nothing: the mocks are read-only (#152 D8).
 */
export function useAddFeedDraft() {
  const { data: folders = [] } = useFeedFolders();
  const [url, setUrl] = useState("");
  const [folder, setFolder] = useState("");
  const [isAggregator, setIsAggregator] = useState(false);

  /** The form's `onSubmit`: nothing leaves the page. */
  function keepOnThePage(event: FormEvent) {
    event.preventDefault();
  }

  return {
    folders,
    url,
    setUrl,
    folder,
    setFolder,
    isAggregator,
    setIsAggregator,
    keepOnThePage,
  };
}
