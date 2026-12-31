import type { RoleTemplate } from '../userAdmin';
import { OptionPicker } from './OptionPicker';

type Props = {
  visible: boolean;
  title: string;
  templates: RoleTemplate[];
  selectedId?: string;
  onSelect: (template: RoleTemplate) => void;
  onClose: () => void;
};

/** Role templates for facilities or pharmacies (web: Role / Role Group select). */
export function RoleTemplatePicker({
  visible,
  title,
  templates,
  selectedId,
  onSelect,
  onClose,
}: Props) {
  return (
    <OptionPicker
      visible={visible}
      title={title}
      options={templates.map((t) => ({ id: t.id, name: t.name, detail: t.roles.join(', ') }))}
      selectedIds={selectedId ? [selectedId] : []}
      onChange={([id]) => {
        const template = templates.find((t) => t.id === id);
        if (template) onSelect(template);
      }}
      onClose={onClose}
      emptyText="No roles are set up."
    />
  );
}
