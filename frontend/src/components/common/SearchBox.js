import React from "react";
import { Search } from "lucide-react";

function SearchBox({ valor, onCambiar, placeholder }) {
  return (
    <div className="search-box">
      <Search size={19} />
      <input
        aria-label={placeholder}
        placeholder={placeholder}
        value={valor}
        onChange={(e) => onCambiar(e.target.value)}
      />
    </div>
  );
}

export default SearchBox;
