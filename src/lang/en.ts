import { LangMessages } from "../types";

export const en: LangMessages = {
  accepted: "The :attribute must be accepted.",
  after: "The :attribute must be after :after.",
  after_or_equal: "The :attribute must be equal or after :after_or_equal.",
  alpha: "The :attribute field must contain only alphabetic characters.",
  alpha_dash:
    "The :attribute field may only contain alpha-numeric characters, as well as dashes and underscores.",
  alpha_num: "The :attribute field must be alphanumeric.",
  array: "The :attribute must be an array.",
  before: "The :attribute must be before :before.",
  before_or_equal: "The :attribute must be equal or before :before_or_equal.",
  between: {
    numeric: "The :attribute field must be between :min and :max.",
    string: "The :attribute field must be between :min and :max characters.",
  },
  boolean: "The :attribute field must be true or false.",
  confirmed: "The :attribute confirmation does not match.",
  date: "The :attribute is not a valid date format.",
  digits: "The :attribute must be :digits digits.",
  digits_between: "The :attribute field must be between :min and :max digits.",
  different: "The :attribute and :different must be different.",
  distinct: "The :attribute field has a duplicate value.",
  email: "The :attribute format is invalid.",
  ends_with: "The :attribute must end with one of the following: :values.",
  gt: {
    numeric: "The :attribute must be greater than :gt.",
    string: "The :attribute must be greater than :gt characters.",
  },
  gte: {
    numeric: "The :attribute must be greater than or equal to :gte.",
    string: "The :attribute must be greater than or equal to :gte characters.",
  },
  hex: "The :attribute field should have hexadecimal format.",
  in: "The selected :attribute is invalid.",
  integer: "The :attribute must be an integer.",
  ip: "The :attribute must be a valid IP address.",
  ipv4: "The :attribute must be a valid IPv4 address.",
  ipv6: "The :attribute must be a valid IPv6 address.",
  json: "The :attribute must be a valid JSON string.",
  lt: {
    numeric: "The :attribute must be less than :lt.",
    string: "The :attribute must be less than :lt characters.",
  },
  lte: {
    numeric: "The :attribute must be less than or equal to :lte.",
    string: "The :attribute must be less than or equal to :lte characters.",
  },
  max: {
    numeric: "The :attribute may not be greater than :max.",
    string: "The :attribute may not be greater than :max characters.",
  },
  min: {
    numeric: "The :attribute must be at least :min.",
    string: "The :attribute must be at least :min characters.",
  },
  not_in: "The selected :attribute is invalid.",
  numeric: "The :attribute must be a number.",
  present: "The :attribute field must be present (but can be empty).",
  required: "The :attribute field is required.",
  required_if: "The :attribute field is required when :other is :value.",
  required_unless:
    "The :attribute field is required when :other is not :value.",
  required_with: "The :attribute field is required when :field is not empty.",
  required_with_all:
    "The :attribute field is required when :fields are not empty.",
  required_without: "The :attribute field is required when :field is empty.",
  required_without_all:
    "The :attribute field is required when :fields are empty.",
  same: "The :attribute and :same fields must match.",
  size: {
    numeric: "The :attribute must be :size.",
    string: "The :attribute must be :size characters.",
  },
  starts_with: "The :attribute must start with one of the following: :values.",
  string: "The :attribute must be a string.",
  url: "The :attribute format is invalid.",
  uuid: "The :attribute must be a valid UUID.",
  regex: "The :attribute format is invalid.",
  def: "The :attribute attribute has errors.",
  attributes: {},
};
