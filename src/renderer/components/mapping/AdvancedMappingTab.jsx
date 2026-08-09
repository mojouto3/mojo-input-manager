import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Upload } from 'lucide-react';
import Card from '../Card';
import InputPicker from './InputPicker';
import RuleCard from './RuleCard';
import GremlinImportDialog from './GremlinImportDialog';
import { getRuleFor, setBaseAction, clearBaseAction, setConditionAction, clearCondition } from '../../lib/mappingEngine';
import { describeInputKey } from '../../lib/inputKeys';

const mim = typeof window !== 'undefined' ? window.mim : undefined;

// Editor for one saved game profile's rules. `profile` is the full
// mappingSetups entry (already normalized with modes/library/sequences/
// bindings by the main process, see src/main/mappingSetups.js), `devices` is
// the same live Gamepad API list Mapping.jsx already polls. Modes exist only
// inside mappingEngine.js's reconciliation helpers, this component and
// everything it renders talks entirely in "rules" (see RuleCard.jsx).
export default function AdvancedMappingTab({ profile, devices, activeOutputs, onSaved }) {
  const [setup, setSetup] = useState(profile);
  const [selectedInput, setSelectedInput] = useState(null);
  const [showGremlinImport, setShowGremlinImport] = useState(false);

  useEffect(() => {
    setSetup(profile);
    setSelectedInput(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile.id]);

  async function persist(nextSetup) {
    setSetup(nextSetup);
    await mim.mappingSetups.update(profile.id, {
      modes: nextSetup.modes,
      library: nextSetup.library,
      sequences: nextSetup.sequences,
      bindings: nextSetup.bindings,
      shiftKeys: nextSetup.shiftKeys
    });
    onSaved?.();
  }

  // A key can't occupy both Shift slots at once, clear it from the other
  // slot first if it was there.
  function setShiftKeySlot(index, key) {
    const shiftKeys = [setup.shiftKeys?.[0] ?? null, setup.shiftKeys?.[1] ?? null];
    for (let i = 0; i < shiftKeys.length; i++) {
      if (i !== index && shiftKeys[i] === key) shiftKeys[i] = null;
    }
    shiftKeys[index] = key;
    persist({ ...setup, shiftKeys: shiftKeys.filter(Boolean) });
  }

  const boundKeys = new Set();
  for (const d of devices) {
    d.axes.forEach((_, i) => {
      const key = `${d.id}:axis:${i}`;
      const rule = getRuleFor(setup, key);
      if (rule.base || rule.conditions.length > 0) boundKeys.add(key);
    });
    d.buttons.forEach((_, i) => {
      const key = `${d.id}:button:${i}`;
      const rule = getRuleFor(setup, key);
      if (rule.base || rule.conditions.length > 0) boundKeys.add(key);
    });
  }

  const rule = selectedInput ? getRuleFor(setup, selectedInput.key) : null;

  // Every already-calibrated Hat Buttons axis in this profile, so the user
  // can copy a full calibration onto a second, similar stick instead of
  // repeating the hands-free wizard from scratch (common with two matching
  // sticks, e.g. a left/right pair of the same HOTAS).
  const hatButtonsPresets = [];
  for (const d of devices) {
    d.axes.forEach((_, i) => {
      const key = `${d.id}:axis:${i}`;
      const inputRule = getRuleFor(setup, key);
      const directions = inputRule.base?.type === 'hatButtons' ? inputRule.base.config?.directions : null;
      if (directions && Object.keys(directions).length > 0) {
        hatButtonsPresets.push({ inputKey: key, label: describeInputKey(devices, key), config: inputRule.base.config });
      }
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <button
          onClick={() => setShowGremlinImport(true)}
          className="glass-surface flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-mim-muted transition-colors hover:text-white"
        >
          <Upload size={12} />
          Import from Joystick Gremlin...
        </button>
      </div>

      <Card hover={false} className="p-4">
        <InputPicker
          devices={devices}
          selectedInputKey={selectedInput?.key ?? null}
          onSelect={setSelectedInput}
          boundKeys={boundKeys}
          shiftKeys={setup.shiftKeys ?? []}
        />
      </Card>

      <AnimatePresence mode="wait">
        {selectedInput && rule && (
          <motion.div
            key={selectedInput.key}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
          >
            <Card hover={false} className="p-4">
              <RuleCard
                inputKey={selectedInput.key}
                inputLabel={`${selectedInput.deviceLabel}, ${selectedInput.inputLabel}`}
                inputKind={selectedInput.kind}
                inputIndex={selectedInput.index}
                rule={rule}
                devices={devices}
                activeOutputs={activeOutputs?.[selectedInput.key] ?? []}
                hatButtonsPresets={hatButtonsPresets.filter((p) => p.inputKey !== selectedInput.key)}
                shiftKeys={setup.shiftKeys ?? []}
                onSetShiftKey={setShiftKeySlot}
                onSetBase={(action) => persist(setBaseAction(setup, selectedInput.key, action))}
                onClearBase={() => persist(clearBaseAction(setup, selectedInput.key))}
                onSetCondition={(triggerKey, action) => persist(setConditionAction(setup, triggerKey, selectedInput.key, action))}
                onRemoveCondition={(triggerModeId) => persist(clearCondition(setup, triggerModeId, selectedInput.key))}
              />
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      <GremlinImportDialog
        open={showGremlinImport}
        devices={devices}
        setup={setup}
        onImport={(nextSetup) => persist(nextSetup)}
        onClose={() => setShowGremlinImport(false)}
      />
    </div>
  );
}
