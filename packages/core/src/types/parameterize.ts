export type ParameterizedString = string & {
  __mytracelight_template_string__?: string;
  __mytracelight_template_values__?: unknown[];
};
