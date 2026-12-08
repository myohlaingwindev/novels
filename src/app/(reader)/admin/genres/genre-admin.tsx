"use client";

import { useActionState, useState } from "react";
import type { FormState } from "@/controllers/auth";
import type { GenreRecord } from "@/services/novels/genre";
import { genreTree } from "@/services/novels/genre-label";
import { addGenreAdminAction, deleteGenreAdminAction, moveGenreAdminAction, updateGenreAdminAction } from "@/controllers/admin/genres";
import { Dropdown } from "@/components/dropdown";

export type AdminGenre = GenreRecord & { novels: number };

export function GenreAdmin({ genres }: { genres: AdminGenre[] }) {
  const [addState, addAction] = useActionState(addGenreAdminAction, null as FormState);
  const [editing, setEditing] = useState<number | null>(null);
  const rows = genreTree(genres);
  const edited = genres.find((genre) => genre.id === editing);
  const topLevel = genres.filter((genre) => !genre.parentSlug);
  return (
    <>
      <section className="panel">
        <h2>Add a genre</h2>
        <form action={addAction}>
          <div className="split">
            <div className="field">
              <label htmlFor="genre-name">Name</label>
              <input id="genre-name" name="label" placeholder="e.g. Thriller" required />
            </div>
            <div className="field">
              <label htmlFor="genre-slug">Slug</label>
              <input id="genre-slug" name="slug" placeholder="thriller" required />
            </div>
            <div className="field">
              <label htmlFor="genre-burmese">Burmese</label>
              <input id="genre-burmese" name="labelMy" placeholder="သမိုင်း" required />
            </div>
            <ParentField id="genre-parent" options={topLevel} />
          </div>
          <div className="field">
            <label htmlFor="genre-description">Description</label>
            <textarea id="genre-description" name="description" className="genre-description" maxLength={300} />
          </div>
          <button className="btn" type="submit">
            Add genre
          </button>
        </form>
        {addState?.error ? <p className="error">{addState.error}</p> : null}
        <span className="hint">
          The slug is used in links, like /genres/thriller. The description appears at the top of the genre page.
        </span>
      </section>
      {edited ? (
        <EditGenre
          key={edited.id}
          genre={edited}
          parents={topLevel.filter((genre) => genre.id !== edited.id)}
          hasChildren={genres.some((genre) => genre.parentSlug === edited.slug)}
          onClose={() => setEditing(null)}
        />
      ) : null}
      <div className="user-table genre-table">
        <div className="user-scroll">
          <table>
            <thead>
              <tr>
                <th scope="col">Order</th>
                <th scope="col">Name</th>
                <th scope="col">Slug</th>
                <th scope="col">Novels</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((genre) => {
                const siblings = rows.filter((item) => item.parentSlug === genre.parentSlug);
                const hasChildren = genres.some((item) => item.parentSlug === genre.slug);
                const blocked = genre.novels > 0 ? "in use" : hasChildren ? "has sub-genres" : "";
                return (
                  <tr key={genre.id} className={genre.parentSlug ? "is-sub" : undefined}>
                    <td className="genre-order">
                      <MoveButton genre={genre} direction="up" disabled={siblings[0] === genre} />
                      <MoveButton genre={genre} direction="down" disabled={siblings.at(-1) === genre} />
                    </td>
                    <td className="genre-name">
                      <b>{genre.label}</b>
                      <span className="genre-meta">
                        /{genre.slug} · {genre.novels} {genre.novels === 1 ? "novel" : "novels"}
                      </span>
                    </td>
                    <td className="genre-extra">{genre.slug}</td>
                    <td className="genre-extra">{genre.novels}</td>
                    <td className="genre-buttons">
                      <div className="genre-actions">
                        <button className="btn2" type="button" aria-label={`Edit ${genre.label}`} onClick={() => setEditing(genre.id)}>
                          Edit
                        </button>
                        <form action={deleteGenreAdminAction}>
                          <input type="hidden" name="id" value={genre.id} />
                          <button
                            className="btn2 danger"
                            type="submit"
                            disabled={blocked !== ""}
                            aria-label={blocked ? `Delete ${genre.label} (${blocked})` : `Delete ${genre.label}`}
                          >
                            Delete
                          </button>
                        </form>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      <p className="hint">Genres that have novels or sub-genres can’t be deleted. Move those first.</p>
    </>
  );
}

function MoveButton({ genre, direction, disabled }: { genre: AdminGenre; direction: "up" | "down"; disabled: boolean }) {
  return (
    <form action={moveGenreAdminAction}>
      <input type="hidden" name="id" value={genre.id} />
      <input type="hidden" name="direction" value={direction} />
      <button className="nudge" type="submit" aria-label={`Move ${genre.label} ${direction}`} disabled={disabled}>
        {direction === "up" ? "▲" : "▼"}
      </button>
    </form>
  );
}

function ParentField({
  id,
  options,
  value = "",
  disabled = false,
}: {
  id: string;
  options: AdminGenre[];
  value?: string;
  disabled?: boolean;
}) {
  return (
    <div className="field">
      <label htmlFor={id}>Parent genre</label>
      <Dropdown
        id={id}
        name="parentSlug"
        defaultValue={value}
        disabled={disabled}
        options={[{ value: "", label: "None (top level)" }, ...options.map((option) => ({ value: option.slug, label: option.label }))]}
      />
    </div>
  );
}

function EditGenre({
  genre,
  parents,
  hasChildren,
  onClose,
}: {
  genre: AdminGenre;
  parents: AdminGenre[];
  hasChildren: boolean;
  onClose: () => void;
}) {
  const [state, action] = useActionState(updateGenreAdminAction, null as FormState);
  return (
    <section className="panel">
      <h2>Edit {genre.label}</h2>
      <form action={action}>
        <input type="hidden" name="id" value={genre.id} />
        <div className="split">
          <div className="field">
            <label htmlFor="edit-name">Name</label>
            <input id="edit-name" name="label" defaultValue={genre.label} required autoFocus />
          </div>
          <div className="field">
            <label htmlFor="edit-burmese">Burmese</label>
            <input id="edit-burmese" name="labelMy" defaultValue={genre.labelMy} required />
          </div>
          <ParentField id="edit-parent" options={parents} value={genre.parentSlug} disabled={hasChildren} />
        </div>
        <div className="field">
          <label htmlFor="edit-description">Description</label>
          <textarea
            id="edit-description"
            name="description"
            className="genre-description"
            maxLength={300}
            defaultValue={genre.description}
          />
        </div>
        <p className="hint">Slug stays {genre.slug}.</p>
        <div className="genre-actions">
          <button className="btn" type="submit">
            Save
          </button>
          <button className="btn2" type="button" onClick={onClose}>
            Cancel
          </button>
        </div>
      </form>
      {state?.error ? <p className="error">{state.error}</p> : null}
    </section>
  );
}
