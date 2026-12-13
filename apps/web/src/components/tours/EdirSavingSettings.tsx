"use client";

import { useState } from "react";
import { ActionForm } from "@/components/common/ActionForm";
import { CurrencyInput } from "@/components/common/CurrencyInput";
import { CurrentPasswordField } from "@/components/common/CurrentPasswordField";
import { DeleteButton } from "@/components/common/Buttons";
import {
  createEdirName,
  deleteEdirName,
  updateEdirName,
} from "@/app/dashboard/actions";
import type { EdirName } from "@app/types";

type EdirAction = "add" | "edit" | "delete";
const NEW_EDIR_NAME = "new";

function DefaultContributionAmountField({
  fieldName,
  label,
  value,
}: {
  fieldName: string;
  label: string;
  value: number | null | undefined;
}) {
  return (
    <label className="edir-settings-amount">
      {label} (optional)
      <CurrencyInput
        name={fieldName}
        wrapperClassName="edir-settings-currency-input"
        type="number"
        min="0.01"
        max="9999999999.99"
        step="0.01"
        placeholder="0.00"
        defaultValue={value ?? ""}
      />
      <span className="edir-settings-hint">
        Prefills this amount in Finance. Leave blank for no default.
      </span>
    </label>
  );
}

function DefaultOverduePenaltyRateField({
  value,
}: {
  value: number | null | undefined;
}) {
  return (
    <label className="edir-settings-amount">
      Default overdue penalty (%) (optional)
      <input
        name="defaultOverduePenaltyRate"
        type="number"
        min="0"
        max="999.99"
        step="0.01"
        placeholder="0.00"
        defaultValue={value ?? ""}
      />
      <span className="edir-settings-hint">
        Applied once after a due date is set and passes, based on the original
        contribution.
      </span>
    </label>
  );
}

export function EdirSavingSettings({
  names,
  canManage,
  canDelete,
}: {
  names: EdirName[];
  canManage: boolean;
  canDelete: boolean;
}) {
  const [action, setAction] = useState<EdirAction>("add");
  const [selectedId, setSelectedId] = useState(NEW_EDIR_NAME);
  const selectedName =
    names.find((edirName) => String(edirName.id) === selectedId) ?? null;

  const changeAction = (nextAction: EdirAction) => {
    setAction(nextAction);
    setSelectedId(
      nextAction === "add"
        ? NEW_EDIR_NAME
        : names.length > 0
          ? String(names[0].id)
          : "",
    );
  };

  return (
    <div className="edir-settings-manager">
      <div>
        <h2 id="social-management-heading">Social management</h2>
        <p className="meta">Manage Edir names. Add balances and details in Finance.</p>
      </div>
      {!canManage ? (
        <p className="meta">You do not have permission to manage Edir names.</p>
      ) : (
        <div className="edir-settings-controls">
          <label>
            Edir name
            {action === "add" ? (
              <select value={NEW_EDIR_NAME} disabled>
                <option value={NEW_EDIR_NAME}>Add new Edir name...</option>
              </select>
            ) : (
              <select
                value={selectedId}
                onChange={(event) => setSelectedId(event.currentTarget.value)}
              >
                {names.length === 0 && (
                  <option value="">No Edir names yet</option>
                )}
                {names.map((edirName) => (
                  <option key={edirName.id} value={edirName.id}>
                    {edirName.name}
                  </option>
                ))}
              </select>
            )}
          </label>
          <label>
            Action
            <select
              value={action}
              onChange={(event) =>
                changeAction(event.currentTarget.value as EdirAction)
              }
            >
              <option value="add">Add</option>
              <option value="edit" disabled={names.length === 0}>
                Edit
              </option>
              {canDelete && (
                <option value="delete" disabled={names.length === 0}>
                  Delete
                </option>
              )}
            </select>
          </label>
        </div>
      )}

      {canManage && action === "add" && (
        <ActionForm
          action={createEdirName}
          submit="Save"
          className="edir-settings-form"
        >
          <label className="edir-settings-note">
            <span>
              Edir name
              <span className="required-field-marker" aria-hidden="true">*</span>
            </span>
            <input name="name" minLength={2} maxLength={255} required />
          </label>
          <DefaultContributionAmountField
            fieldName="defaultContributionAmount"
            label="Default contribution"
            value={null}
          />
          <DefaultContributionAmountField
            fieldName="defaultSpecialContributionAmount"
            label="Default special contribution"
            value={null}
          />
          <DefaultOverduePenaltyRateField value={null} />
        </ActionForm>
      )}

      {canManage && action === "edit" && selectedName && (
        <ActionForm
          key={selectedName.id}
          action={updateEdirName.bind(null, selectedName.id)}
          submit="Save changes"
          className="edir-settings-form"
        >
          <label className="edir-settings-note">
            <span>
              Edir name
              <span className="required-field-marker" aria-hidden="true">*</span>
            </span>
            <input
              name="name"
              defaultValue={selectedName.name}
              minLength={2}
              maxLength={255}
              required
            />
          </label>
          <DefaultContributionAmountField
            fieldName="defaultContributionAmount"
            label="Default contribution"
            value={selectedName.defaultContributionAmount}
          />
          <DefaultContributionAmountField
            fieldName="defaultSpecialContributionAmount"
            label="Default special contribution"
            value={selectedName.defaultSpecialContributionAmount}
          />
          <DefaultOverduePenaltyRateField
            value={selectedName.defaultOverduePenaltyRate}
          />
          <CurrentPasswordField />
        </ActionForm>
      )}

      {canManage && action === "delete" && selectedName && (
        <div className="edir-settings-delete">
          <strong>{selectedName.name}</strong>
          <DeleteButton
            action={deleteEdirName.bind(null, selectedName.id)}
            what={`Edir name "${selectedName.name}"`}
          />
        </div>
      )}
    </div>
  );
}
