import { Autocomplete } from "@mui/material";
import styled from "styled-components";

export const TagAutocomplete = styled(Autocomplete)`
  && .MuiOutlinedInput-root {
    height: 40px;
    box-sizing: border-box;
    align-content: center;
    padding-top: 0 !important;
    padding-bottom: 0 !important;
  }

  .MuiChip-root {
    height: 24px;
    margin-top: 2px;
    margin-bottom: 2px;
    font-size: 0.75rem;
  }

  .MuiChip-label {
    padding-right: 8px;
    padding-left: 8px;
  }
` as typeof Autocomplete;
