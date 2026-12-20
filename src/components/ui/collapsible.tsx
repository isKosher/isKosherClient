"use client";

import * as CollapsiblePrimitive from "@radix-ui/react-collapsible";

// Unstyled primitive: the trigger and content take their look from the consumer
// (use tokens such as `text-ink-2`, `border-line` at the call site).
const Collapsible = CollapsiblePrimitive.Root;

const CollapsibleTrigger = CollapsiblePrimitive.CollapsibleTrigger;

const CollapsibleContent = CollapsiblePrimitive.CollapsibleContent;

export { Collapsible, CollapsibleTrigger, CollapsibleContent };
