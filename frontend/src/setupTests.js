import "@testing-library/jest-dom";
import { TextEncoder, TextDecoder } from "util";

// jsdom de Jest 27 (react-scripts 5) no expone TextEncoder; React Router 7 lo necesita.
global.TextEncoder = global.TextEncoder || TextEncoder;
global.TextDecoder = global.TextDecoder || TextDecoder;
