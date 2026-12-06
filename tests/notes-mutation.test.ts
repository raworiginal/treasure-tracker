import assert from "node:assert/strict";
import test from "node:test";
import { runNotesMutation, saveNoteDraft } from "../app/utils/notes-mutation";

test("note mutations ignore overlapping submissions until the active mutation finishes", async () => {
  const state = { active: false };
  let releaseMutation!: () => void;
  let saveCalls = 0;
  let deleteCalls = 0;
  const firstMutation = new Promise<void>((resolve) => {
    releaseMutation = resolve;
  });

  const firstSave = runNotesMutation(state, async () => {
    saveCalls += 1;
    await firstMutation;
  });

  assert.equal(state.active, true);
  assert.equal(
    await runNotesMutation(state, async () => {
      saveCalls += 1;
    }),
    false,
  );
  assert.equal(
    await runNotesMutation(state, async () => {
      deleteCalls += 1;
    }),
    false,
  );
  assert.equal(saveCalls, 1);
  assert.equal(deleteCalls, 0);

  releaseMutation();
  assert.equal(await firstSave, true);
  assert.equal(state.active, false);
  assert.equal(
    await runNotesMutation(state, async () => {
      deleteCalls += 1;
    }),
    true,
  );
  assert.equal(deleteCalls, 1);
});

test("failed note saves keep the draft and do not clear the form", async () => {
  const draft = { title: "Keep this title", content: "Keep this content" };
  let currentDraft = draft;
  let clearCalls = 0;

  await assert.rejects(
    saveNoteDraft(
      draft,
      async () => {
        throw new Error("Save failed");
      },
      () => {
        clearCalls += 1;
        currentDraft = { title: "", content: "" };
      },
    ),
    /Save failed/,
  );

  assert.deepEqual(currentDraft, draft);
  assert.equal(clearCalls, 0);
});
