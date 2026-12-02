# Push Docker Image to ECR - Manual Steps

## Current Image Ready to Push
- **Image ID**: `c877f78a6617`
- **Tag**: `ess-web:latest`
- **Contains**: Fresh build with UserRoleId/UserRoleName mapping + production API URL

## Step 1: Install AWS CLI (if not installed)

Download and install from: https://aws.amazon.com/cli/

Or using winget:
```powershell
winget install -e --id Amazon.AWSCLI
```

After installation, **restart PowerShell** to refresh PATH.

## Step 2: Configure AWS Credentials

```powershell
aws configure
```

Enter your:
- AWS Access Key ID
- AWS Secret Access Key  
- Default region: `ap-southeast-1`
- Default output format: `json`

## Step 3: Login to ECR

```powershell
aws ecr get-login-password --region ap-southeast-1 | docker login --username AWS --password-stdin 085464833615.dkr.ecr.ap-southeast-1.amazonaws.com
```

## Step 4: Tag the Image

```powershell
docker tag ess-web:latest 085464833615.dkr.ecr.ap-southeast-1.amazonaws.com/ess-web:latest
```

## Step 5: Push to ECR

```powershell
docker push 085464833615.dkr.ecr.ap-southeast-1.amazonaws.com/ess-web:latest
```

## Step 6: Force ECS to Update

```powershell
aws ecs update-service --cluster ess-web-cluster --service ess-web-task-service-ztakm2kh --force-new-deployment --region ap-southeast-1
```

---

## Alternative: Use GitHub Actions

If you have GitHub Actions set up, you can:
1. Commit and push your code to the repository
2. GitHub Actions will automatically build and deploy

---

## Verification After Deployment

1. Wait 3-5 minutes for ECS to roll out new tasks
2. Open https://erp.ess.edu.ph in **Incognito mode**
3. Check Network tab - should call `https://api.erp.ess.edu.ph`
4. Test User Maintenance - roles should display with UserRoleName
