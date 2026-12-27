import { memo } from 'react';
import Button, {
  ButtonLook,
} from '../../../../components/common/Button/Button';

const ProfileActions = () => {
  return (
    <div className="grid-cols-3 grid-rows-2 grid gap-1">
      <Button label="Save" />
      <Button label="New" />
      <Button label="Rename" />
      <Button label="Import" />
      <Button label="Export" />
      <Button label="Delete" look={ButtonLook.DANGER} />
    </div>
  );
};

export default memo(ProfileActions);
