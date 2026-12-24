# Deploying to AWS

```
Visitor -> CloudFront (HTTPS, firewall) -> private load balancer -> Fargate: web, api -> RDS Postgres
```

The load balancer and database have no public address. The containers can reach out to
Stripe and Google, but only the load balancer can connect to them.

## Approximate cost

Rough monthly figures for us-west-2 with light traffic. Check them in the
[AWS calculator](https://calculator.aws/) before deploying.

| | USD |
| --- | --- |
| Load balancer | 17-22 |
| Fargate, two small containers with public IPs | 21 |
| RDS Postgres, db.t4g.micro, 20 GB | 14 |
| Firewall, secrets, logs, traffic | 8-10 |
| **Total** | **about 60-70** |

A budget alert emails you at 80% of `monthly_budget_usd`. It covers the whole AWS account.

## First deployment

1. **Check the account.** This must be the account you intend to use:

   ```bash
   aws sts get-caller-identity --profile default
   ```

2. **Create a private bucket for Terraform's records.** They include the database password,
   so keep this bucket private. Bucket names are unique worldwide; choose your own.

   ```bash
   BUCKET=guruseva-terraform-CHOOSE-A-SUFFIX
   aws s3api create-bucket --bucket $BUCKET --region us-west-2 \
     --create-bucket-configuration LocationConstraint=us-west-2
   aws s3api put-bucket-versioning --bucket $BUCKET \
     --versioning-configuration Status=Enabled
   printf 'bucket  = "%s"\nregion  = "us-west-2"\nprofile = "default"\n' $BUCKET > infra/backend.hcl
   ```

3. **Fill in the settings and connect Terraform.**

   ```bash
   cp infra/terraform.tfvars.example infra/terraform.tfvars   # then edit it
   terraform -chdir=infra init -backend-config=backend.hcl
   ```

4. **Commit, then deploy.** Terraform lists every change and waits for you to type `yes`.

   ```bash
   ./scripts/deploy.sh
   ```

5. **Confirm the sender address** using the link AWS emails to `email_from_address`.

6. **Create the first admin and starter content.** This needs the
   [Session Manager plugin](https://docs.aws.amazon.com/systems-manager/latest/userguide/session-manager-working-with-install-plugin.html).

   ```bash
   TASK=$(aws ecs list-tasks --cluster guruseva --service-name api --query 'taskArns[0]' --output text)
   run() { aws ecs execute-command --cluster guruseva --task $TASK --container api --interactive --command "$1"; }
   run "python -m app.cli make-admin you@example.com"
   run "python -m app.cli seed --meeting-url YOUR_ZOOM_LINK"
   ```

Later releases need only a commit and `./scripts/deploy.sh`.

## Before inviting the Sangat

**Email.** New AWS accounts can only send to confirmed addresses. In the SES console, choose
*Request production access*. Until AWS approves it, new members will not receive their
confirmation link. Email sent from a Gmail or Yahoo address through AWS often lands in spam,
so a domain is strongly recommended before launch.

**Google sign-in.** Create an OAuth client in the
[Google console](https://console.cloud.google.com/apis/credentials) with the redirect address
`https://YOUR-SITE/api/auth/google/callback`.

**Donations.** In Stripe, add a webhook for `https://YOUR-SITE/api/donations/webhook` with:
`checkout.session.completed`, `checkout.session.async_payment_succeeded`,
`checkout.session.async_payment_failed`, `checkout.session.expired`, `charge.refunded`.
Set `nonprofit_legal_name` and `nonprofit_ein` in `terraform.tfvars`. Start with Stripe's test
keys and make a test donation before using live keys. Have your treasurer check the receipt
wording in `backend/app/routers/donations.py`.

Put the Google and Stripe keys in AWS Secrets Manager under `guruseva/integrations`, then
restart the API so it reads them:

```bash
aws ecs update-service --cluster guruseva --service api --force-new-deployment
```

## Adding a domain later

Request a certificate for it in ACM in **us-east-1**, then in `infra/edge.tf` set `aliases` and
`viewer_certificate` on the CloudFront distribution, and change `site_url` in `infra/main.tf`.
Update the Google and Stripe addresses to match.

## Removing everything

The database is protected from deletion. Set `deletion_protection = false` in
`infra/database.tf` and apply that first. `terraform destroy` then keeps a final snapshot.
