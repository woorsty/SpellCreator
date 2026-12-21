import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import React from "react";
import type { Sound, SoundType } from "../../types";
import { SoundBulkImport } from "./SoundBulkImport";

const createFile = (name: string): File =>
  new File(["dummy-audio"], name, { type: "audio/mpeg" });

const baseSound: Sound = {
  id: "s-1",
  sceneIds: [],
  name: "Test-Sound",
  fileName: "test.mp3",
  mimeType: "audio/mpeg",
  type: "oneshot",
  volume: 1,
  loop: false,
  createdAt: Date.now(),
};

const baseResult = {
  imported: [baseSound],
  failed: [] as Array<{ file: File; message: string }>,
};

function renderBulkImport(
  props: Partial<{
    onImportSounds: (
      items: Array<{ file: File; name: string }>,
      type: SoundType
    ) => Promise<{
      imported: Sound[];
      failed: Array<{ file: File; message: string }>;
    }>;
  }> = {}
) {
  const onImportSounds = vi.fn(
    props.onImportSounds ?? (async () => baseResult)
  );
  return {
    ...render(<SoundBulkImport onImportSounds={onImportSounds} />),
    onImportSounds,
  };
}

describe("SoundBulkImport", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("should_render_file_input_with_multiple_attribute", () => {
    renderBulkImport();
    const input = screen.getByTestId("bulk-file-input") as HTMLInputElement;
    expect(input.multiple).toBe(true);
    expect(input.accept).toBe("audio/*");
  });

  it("should_show_selected_files_in_list_after_selection", () => {
    renderBulkImport();
    const input = screen.getByTestId("bulk-file-input") as HTMLInputElement;
    const files = [createFile("feuerball.mp3"), createFile("wald.mp3")];
    Object.defineProperty(input, "files", { value: files });
    fireEvent.change(input);

    expect(screen.getByText(/feuerball\.mp3/)).not.toBeNull();
    expect(screen.getByText(/wald\.mp3/)).not.toBeNull();
  });

  it("should_render_name_input_for_each_file", () => {
    renderBulkImport();
    const input = screen.getByTestId("bulk-file-input") as HTMLInputElement;
    const files = [createFile("feuerball.mp3")];
    Object.defineProperty(input, "files", { value: files });
    fireEvent.change(input);

    const nameInputs = screen.getAllByPlaceholderText(/feuerball/);
    expect(nameInputs).toHaveLength(1);
  });

  it("should_update_name_when_typing_in_name_input", () => {
    renderBulkImport();
    const input = screen.getByTestId("bulk-file-input") as HTMLInputElement;
    const files = [createFile("feuerball.mp3")];
    Object.defineProperty(input, "files", { value: files });
    fireEvent.change(input);

    const nameInput = screen.getAllByPlaceholderText(/feuerball/)[0] as HTMLInputElement;
    fireEvent.change(nameInput, { target: { value: "Mein Feuerball" } });
    expect(nameInput.value).toBe("Mein Feuerball");
  });

  it("should_render_play_button_for_each_file", () => {
    renderBulkImport();
    const input = screen.getByTestId("bulk-file-input") as HTMLInputElement;
    const files = [createFile("feuerball.mp3")];
    Object.defineProperty(input, "files", { value: files });
    fireEvent.change(input);

    const playBtns = screen.getAllByTitle("Vorspielen");
    expect(playBtns).toHaveLength(1);
    expect((playBtns[0] as HTMLButtonElement).textContent).toBe("▶");
  });

  it("should_toggle_play_button_to_stop_when_playing", () => {
    renderBulkImport();
    const input = screen.getByTestId("bulk-file-input") as HTMLInputElement;
    const files = [createFile("feuerball.mp3")];
    Object.defineProperty(input, "files", { value: files });
    fireEvent.change(input);

    const playBtn = screen.getByTitle("Vorspielen") as HTMLButtonElement;
    fireEvent.click(playBtn);
    expect(playBtn.getAttribute("aria-pressed")).toBe("true");
    expect(playBtn.textContent).toBe("⏹");
    expect(screen.getByTitle("Stoppen")).not.toBeNull();
  });

  it("should_render_remove_button_for_each_file", () => {
    renderBulkImport();
    const input = screen.getByTestId("bulk-file-input") as HTMLInputElement;
    const files = [createFile("feuerball.mp3")];
    Object.defineProperty(input, "files", { value: files });
    fireEvent.change(input);

    const removeBtns = screen.getAllByTitle("Entfernen");
    expect(removeBtns).toHaveLength(1);
  });

  it("should_remove_file_from_list_on_remove_button_click", () => {
    renderBulkImport();
    const input = screen.getByTestId("bulk-file-input") as HTMLInputElement;
    const files = [createFile("feuerball.mp3"), createFile("wald.mp3")];
    Object.defineProperty(input, "files", { value: files });
    fireEvent.change(input);

    expect(screen.getByText(/feuerball\.mp3/)).not.toBeNull();
    expect(screen.getByText(/wald\.mp3/)).not.toBeNull();

    const removeBtns = screen.getAllByTitle("Entfernen");
    fireEvent.click(removeBtns[0]);

    expect(screen.queryByText(/feuerball\.mp3/)).toBeNull();
    expect(screen.getByText(/wald\.mp3/)).not.toBeNull();
  });

  it("should_call_onImportSounds_with_items_and_type_on_import", async () => {
    const { onImportSounds } = renderBulkImport();
    const input = screen.getByTestId("bulk-file-input") as HTMLInputElement;
    const files = [createFile("feuerball.mp3")];
    Object.defineProperty(input, "files", { value: files });
    fireEvent.change(input);

    const nameInput = screen.getAllByPlaceholderText(/feuerball/)[0] as HTMLInputElement;
    fireEvent.change(nameInput, { target: { value: "Custom Name" } });

    fireEvent.click(screen.getByText("Alle importieren"));

    await vi.waitFor(() => {
      expect(onImportSounds).toHaveBeenCalledWith(
        [{ file: files[0], name: "Custom Name" }],
        "oneshot"
      );
    });
  });

  it("should_disable_import_button_when_no_files_selected", () => {
    renderBulkImport();
    expect((screen.getByText("Alle importieren") as HTMLButtonElement).disabled).toBe(true);
  });

  it("should_show_success_message_after_successful_import", async () => {
    const { onImportSounds } = renderBulkImport();
    const input = screen.getByTestId("bulk-file-input") as HTMLInputElement;
    const files = [createFile("feuerball.mp3")];
    Object.defineProperty(input, "files", { value: files });
    fireEvent.change(input);

    fireEvent.click(screen.getByText("Alle importieren"));

    await vi.waitFor(() => {
      expect(screen.getByText(/1 Sound\(e\) importiert/)).not.toBeNull();
    });
    expect(onImportSounds).toHaveBeenCalledTimes(1);
  });

  it("should_show_failed_count_when_some_files_fail", async () => {
    const failedFile = createFile("korrupt.mp3");
    const onImportSounds = vi.fn(
      async (_items: Array<{ file: File; name: string }>, _type: SoundType) => ({
        imported: [baseSound],
        failed: [{ file: failedFile, message: "Ungültiges Format" }],
      })
    );
    renderBulkImport({ onImportSounds });

    const input = screen.getByTestId("bulk-file-input") as HTMLInputElement;
    const files = [createFile("feuerball.mp3"), failedFile];
    Object.defineProperty(input, "files", { value: files });
    fireEvent.change(input);

    fireEvent.click(screen.getByText("Alle importieren"));

    await vi.waitFor(() => {
      expect(screen.getByText(/1 Datei\(en\) konnten nicht importiert werden/)).not.toBeNull();
    });
    expect(screen.getByText(/1 Sound\(e\) importiert/)).not.toBeNull();
  });

  it("should_clear_selection_on_clear_button", () => {
    renderBulkImport();
    const input = screen.getByTestId("bulk-file-input") as HTMLInputElement;
    const files = [createFile("feuerball.mp3")];
    Object.defineProperty(input, "files", { value: files });
    fireEvent.change(input);

    expect(screen.getByText(/feuerball\.mp3/)).not.toBeNull();

    fireEvent.click(screen.getByText("Auswahl leeren"));
    expect(screen.queryByText(/feuerball\.mp3/)).toBeNull();
  });

  it("should_disable_import_button_while_importing", async () => {
    let resolveImport: (() => void) | null = null;
    const onImportSounds = vi.fn(
      (_items: Array<{ file: File; name: string }>, _type: SoundType): Promise<{
        imported: Sound[];
        failed: Array<{ file: File; message: string }>;
      }> => {
        return new Promise((resolve) => {
          resolveImport = () => resolve(baseResult);
        });
      }
    );
    renderBulkImport({ onImportSounds });

    const input = screen.getByTestId("bulk-file-input") as HTMLInputElement;
    const files = [createFile("feuerball.mp3")];
    Object.defineProperty(input, "files", { value: files });
    fireEvent.change(input);

    fireEvent.click(screen.getByText("Alle importieren"));

    const importBtn = screen.getByText("Importiere…") as HTMLButtonElement;
    expect(importBtn.disabled).toBe(true);

    resolveImport!();
    await vi.waitFor(() => {
      expect(screen.getByText("Alle importieren").getAttribute("disabled")).toBeNull();
    });
  });
});
