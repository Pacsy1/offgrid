import { useGT } from "gt-react";
import { BookmarkIcon } from "lucide-react";
import { memo } from "react";

import { Button } from "../ui/button";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";
import { STASH_TOGGLE_PROPS } from "./composerStashToggle";

/** Moves the composer's message into the stash, or opens the stash when there is no message. */
export const ComposerBookmarkButton = memo(function ComposerBookmarkButton(props: {
  readonly hasMessage: boolean;
  readonly canBookmark: boolean;
  readonly stashOpen: boolean;
  readonly shortcutLabel: string | null;
  readonly onBookmark: () => void;
  readonly onToggleStash: () => void;
}) {
  const gt = useGT();
  const label = props.hasMessage ? gt`Bookmark message to Stash` : gt`Open Stash`;
  return (
    <SharedTooltipTrigger
      render={
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          {...STASH_TOGGLE_PROPS}
          aria-label={label}
          aria-expanded={props.hasMessage ? undefined : props.stashOpen}
          disabled={props.hasMessage && !props.canBookmark}
          onPointerDown={(event) => event.preventDefault()}
          onClick={props.hasMessage ? props.onBookmark : props.onToggleStash}
        />
      }
      label={
        <>
          {label}
          {props.hasMessage && props.shortcutLabel ? ` (${props.shortcutLabel})` : ""}
        </>
      }
    >
      <BookmarkIcon />
    </SharedTooltipTrigger>
  );
});
