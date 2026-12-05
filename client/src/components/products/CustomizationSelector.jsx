import { Check } from 'lucide-react';
import { formatINR } from '../../utils/formatters';

export function CustomizationSelector({
  groups = [],
  selections = {},
  onChange,
  validationErrors = {},
}) {
  if (!groups.length) return null;

  const handleSingleSelect = (group, option) => {
    const current = selections[group.id] || [];
    const already = current.some((c) => c.option_id === option.id);
    if (already && !group.is_required) {
      onChange(group.id, []);
    } else {
      onChange(group.id, [
        {
          group_id: group.id,
          group_name: group.name,
          option_id: option.id,
          option_name: option.name,
          additional_charge: Number(option.additional_charge || 0),
        },
      ]);
    }
  };

  const handleMultiToggle = (group, option) => {
    const current = selections[group.id] || [];
    const exists = current.some((c) => c.option_id === option.id);
    if (exists) {
      onChange(
        group.id,
        current.filter((c) => c.option_id !== option.id)
      );
      return;
    }

    if (group.max_selections && current.length >= group.max_selections) {
      return;
    }

    onChange(group.id, [
      ...current,
      {
        group_id: group.id,
        group_name: group.name,
        option_id: option.id,
        option_name: option.name,
        additional_charge: Number(option.additional_charge || 0),
      },
    ]);
  };

  const handleTextChange = (group, value) => {
    if (!value.trim()) {
      onChange(group.id, []);
    } else {
      onChange(group.id, [
        {
          group_id: group.id,
          group_name: group.name,
          text_value: value,
          additional_charge: 0,
        },
      ]);
    }
  };

  return (
    <div className="space-y-4">
      {groups.map((group) => {
        const groupSelections = selections[group.id] || [];
        const errMsg = validationErrors[group.id];

        return (
          <div
            key={group.id}
            className={`rounded-2xl border bg-white p-4 ${
              errMsg ? 'border-brand-error' : 'border-brand-border'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-heading text-sm font-semibold text-brand-chocolate">
                  {group.name}
                  {group.is_required && (
                    <span className="ml-1.5 text-xs font-semibold text-brand-pinkDeep">*Required</span>
                  )}
                </h4>
                {group.description && (
                  <p className="mt-0.5 text-xs text-brand-taupe">{group.description}</p>
                )}
              </div>
              {group.selection_type === 'multiple' && (
                <span className="rounded-full bg-brand-cream px-2.5 py-0.5 text-[11px] font-medium text-brand-taupe">
                  Up to {group.max_selections}
                </span>
              )}
            </div>

            {group.selection_type === 'text' ? (
              <div className="mt-3">
                <input
                  type="text"
                  maxLength={80}
                  value={groupSelections[0]?.text_value || ''}
                  onChange={(e) => handleTextChange(group, e.target.value)}
                  placeholder="Enter your custom message (e.g. Happy Birthday!)"
                  className="w-full rounded-xl border border-brand-border px-3.5 py-2 text-sm text-brand-chocolate focus:border-brand-pinkDeep focus:outline-none"
                />
              </div>
            ) : (
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {(group.customization_options || []).map((opt) => {
                  const isSelected = groupSelections.some((c) => c.option_id === opt.id);
                  const charge = Number(opt.additional_charge || 0);
                  const atMax =
                    group.selection_type === 'multiple' &&
                    !isSelected &&
                    group.max_selections &&
                    groupSelections.length >= group.max_selections;

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={atMax}
                      onClick={() =>
                        group.selection_type === 'single'
                          ? handleSingleSelect(group, opt)
                          : handleMultiToggle(group, opt)
                      }
                      className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-left text-xs transition ${
                        isSelected
                          ? 'border-brand-pinkDeep bg-brand-paleBlush font-semibold text-brand-chocolate'
                          : 'border-brand-border bg-white text-brand-charcoal hover:border-brand-pinkDeep/50 disabled:opacity-45'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span
                          className={`flex h-4 w-4 items-center justify-center rounded border ${
                            isSelected
                              ? 'border-brand-pinkDeep bg-brand-pinkDeep text-white'
                              : 'border-brand-border bg-white'
                          }`}
                        >
                          {isSelected && <Check className="h-3 w-3" />}
                        </span>
                        <span>{opt.name}</span>
                      </span>
                      <span className="font-semibold text-brand-pinkDeep">
                        {charge > 0 ? `+${formatINR(charge)}` : 'Free'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {errMsg && <p className="mt-2 text-xs font-medium text-brand-error">{errMsg}</p>}
          </div>
        );
      })}
    </div>
  );
}
