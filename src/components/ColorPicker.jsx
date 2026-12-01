import { COLORS } from "../lib/notes";

const ColorPicker = ({ name, value, onChange }) => (
  <fieldset className="swatches">
    <legend className="visually-hidden">Paper color</legend>
    {COLORS.map((color) => (
      <label key={color.id} className={`swatch paper-${color.id}`} title={color.label}>
        <input
          type="radio"
          name={name}
          value={color.id}
          checked={value === color.id}
          onChange={() => onChange(color.id)}
        />
        <span className="visually-hidden">{color.label}</span>
      </label>
    ))}
  </fieldset>
);

export default ColorPicker;
