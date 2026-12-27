"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight, LoaderCircle, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type RequestFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: () => Promise<void>;
};

const initialValues = {
  title: "",
  priority: "2",
  skill: "api",
  effortPoints: "1",
};

export function RequestFormDialog({
  open,
  onOpenChange,
  onCreated,
}: RequestFormDialogProps) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  function setField(field: keyof typeof initialValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: "" }));
  }

  function handleOpenChange(nextOpen: boolean) {
    onOpenChange(nextOpen);
    if (!nextOpen) {
      setValues(initialValues);
      setErrors({});
      setFormError("");
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setFormError("");
    setErrors({});

    try {
      const response = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: values.title,
          priority: Number(values.priority),
          skill: values.skill,
          effortPoints: Number(values.effortPoints),
        }),
      });
      const result = await response.json();

      if (!response.ok) {
        if (result.fields) setErrors(result.fields);
        setFormError(result.error ?? "Could not create this request.");
        return;
      }

      setValues(initialValues);
      handleOpenChange(false);
      await onCreated();
    } catch {
      setFormError("The queue could not be reached. Try again in a moment.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-[500px]">
        <DialogHeader className="border-b border-border/70 px-6 py-5">
          <div className="mb-1 flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Plus className="size-[18px]" aria-hidden="true" />
          </div>
          <DialogTitle className="text-lg font-semibold tracking-tight">
            Add a request
          </DialogTitle>
          <DialogDescription>
            Give the team enough detail to route this work to the right person.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate>
          <div className="grid gap-5 px-6 py-5">
            <div className="grid gap-2">
              <Label htmlFor="request-title">Request title</Label>
              <Input
                id="request-title"
                autoFocus
                maxLength={120}
                placeholder="e.g. Investigate checkout latency"
                value={values.title}
                aria-invalid={Boolean(errors.title)}
                aria-describedby={errors.title ? "title-error" : undefined}
                onChange={(event) => setField("title", event.target.value)}
              />
              {errors.title && (
                <p id="title-error" className="text-xs text-destructive">
                  {errors.title}
                </p>
              )}
              <p className="text-xs text-muted-foreground">
                {values.title.trim().length}/120 characters
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="grid gap-2">
                <Label htmlFor="request-priority">Priority</Label>
                <Select
                  value={values.priority}
                  onValueChange={(value) => value && setField("priority", value)}
                >
                  <SelectTrigger id="request-priority" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">P1 · Urgent</SelectItem>
                    <SelectItem value="2">P2 · Normal</SelectItem>
                    <SelectItem value="3">P3 · Low</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="request-skill">Skill</Label>
                <Select
                  value={values.skill}
                  onValueChange={(value) => value && setField("skill", value)}
                >
                  <SelectTrigger id="request-skill" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="api">API</SelectItem>
                    <SelectItem value="ui">UI</SelectItem>
                    <SelectItem value="data">Data</SelectItem>
                    <SelectItem value="security">Security</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="request-effort">Effort</Label>
                <Select
                  value={values.effortPoints}
                  onValueChange={(value) =>
                    value && setField("effortPoints", value)
                  }
                >
                  <SelectTrigger id="request-effort" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[1, 2, 3, 4, 5].map((points) => (
                      <SelectItem key={points} value={String(points)}>
                        {points} {points === 1 ? "point" : "points"}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {formError && (
              <p role="alert" className="text-sm text-destructive">
                {formError}
              </p>
            )}
          </div>

          <DialogFooter className="px-6 py-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <LoaderCircle className="animate-spin" aria-hidden="true" />
              ) : (
                <ArrowRight aria-hidden="true" />
              )}
              Create request
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
