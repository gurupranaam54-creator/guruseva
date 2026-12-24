variable "region" {
  type    = string
  default = "us-west-2"
}

variable "aws_profile" {
  description = "AWS CLI profile to deploy with."
  type        = string
  default     = "default"
}

variable "alert_email" {
  description = "Receives budget warnings."
  type        = string
}

variable "email_from_address" {
  description = "Address the site sends from. AWS emails it a confirmation link."
  type        = string
}

variable "image_tag" {
  description = "Version of the containers to run. Set by scripts/deploy.sh."
  type        = string
}

variable "monthly_budget_usd" {
  description = "Covers the whole AWS account, not only this website."
  type        = string
  default     = "90"
}

variable "nonprofit_legal_name" {
  description = "Printed on donation receipts."
  type        = string
  default     = ""
}

variable "nonprofit_ein" {
  description = "Printed on donation receipts."
  type        = string
  default     = ""
}
