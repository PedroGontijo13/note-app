import { CloseIcon, SearchIcon } from "./Icons";

const Search = ({ value, onChange }) => (
  <div className="search">
    <SearchIcon />
    <input
      type="search"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder="Search notes"
      aria-label="Search notes"
    />
    {value && (
      <button type="button" className="icon-button" onClick={() => onChange("")} aria-label="Clear search">
        <CloseIcon />
      </button>
    )}
  </div>
);

export default Search;
