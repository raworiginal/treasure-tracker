export interface NotesMutationState {
  active: boolean;
}

export async function runNotesMutation(
  state: NotesMutationState,
  mutation: () => Promise<void>,
): Promise<boolean> {
  if (state.active) return false;

  state.active = true;
  try {
    await mutation();
    return true;
  } finally {
    state.active = false;
  }
}

export async function saveNoteDraft<T>(
  draft: T,
  save: (draft: T) => Promise<void>,
  onSaved: () => void,
): Promise<void> {
  await save(draft);
  onSaved();
}
