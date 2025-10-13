/**
 * AWS Optimization Analyzer
 * Analyzes resources and generates cost optimization recommendations
 */
export class AWSOptimizationAnalyzer {
    /**
     * Analyze all resources and generate recommendations
     */
    analyzeAll(inventory) {
        const recommendations = [];
        // Right-sizing opportunities
        recommendations.push(...this.analyzeRightSizing(inventory.compute));
        // Idle resource detection
        recommendations.push(...this.analyzeIdleResources(inventory));
        // Storage optimization
        recommendations.push(...this.analyzeStorage(inventory.storage));
        // Database optimization
        recommendations.push(...this.analyzeDatabase(inventory.database));
        return recommendations.sort((a, b) => b.savings - a.savings);
    }
    /**
     * Identify right-sizing opportunities for EC2 instances
     */
    analyzeRightSizing(instances) {
        const recommendations = [];
        for (const instance of instances) {
            if (instance.state !== "running" || !instance.metrics) {
                continue;
            }
            const cpuAvg = instance.metrics.cpuUtilizationAvg;
            // Under-utilized instance (CPU < 20%)
            if (cpuAvg < 20) {
                const suggestedType = this.getSmallerInstanceType(instance.instanceType);
                if (suggestedType) {
                    const currentCost = instance.monthlyEstimatedCost || 0;
                    const suggestedCost = this.estimateInstanceCost(suggestedType);
                    const savings = currentCost - suggestedCost;
                    if (savings > 0) {
                        recommendations.push({
                            id: `rightsizing-${instance.resourceId}`,
                            type: "rightsizing",
                            resourceId: instance.resourceId,
                            resourceName: instance.name,
                            provider: "aws",
                            region: instance.region,
                            service: "EC2",
                            title: "Rightsize Under-utilized EC2 Instance",
                            description: `Instance running at ${cpuAvg.toFixed(1)}% average CPU. Downsize from ${instance.instanceType} to ${suggestedType}`,
                            currentCost,
                            projectedCost: suggestedCost,
                            savings,
                            savingsPercentage: (savings / currentCost) * 100,
                            impact: savings > 100 ? "high" : savings > 50 ? "medium" : "low",
                            effort: "low",
                            confidence: cpuAvg < 10 ? 95 : cpuAvg < 15 ? 90 : 85,
                            reason: `Average CPU utilization is ${cpuAvg.toFixed(1)}% over the last 14 days, indicating the instance is significantly over-provisioned.`,
                            actionSteps: [
                                "1. Review application performance requirements",
                                `2. Create AMI snapshot of current instance`,
                                `3. Launch new ${suggestedType} instance from snapshot`,
                                "4. Test application performance",
                                "5. Terminate old instance after validation",
                            ],
                            estimatedImplementationTime: "30 minutes",
                        });
                    }
                }
            }
            // Over-utilized instance (CPU > 80%)
            if (cpuAvg > 80) {
                const suggestedType = this.getLargerInstanceType(instance.instanceType);
                if (suggestedType) {
                    const currentCost = instance.monthlyEstimatedCost || 0;
                    const suggestedCost = this.estimateInstanceCost(suggestedType);
                    recommendations.push({
                        id: `upsizing-${instance.resourceId}`,
                        type: "rightsizing",
                        resourceId: instance.resourceId,
                        resourceName: instance.name,
                        provider: "aws",
                        region: instance.region,
                        service: "EC2",
                        title: "Upsize Over-utilized EC2 Instance",
                        description: `Instance running at ${cpuAvg.toFixed(1)}% average CPU. Consider upsizing from ${instance.instanceType} to ${suggestedType} for better performance`,
                        currentCost,
                        projectedCost: suggestedCost,
                        savings: 0, // This is a performance recommendation, not cost savings
                        savingsPercentage: 0,
                        impact: "high",
                        effort: "medium",
                        confidence: 85,
                        reason: `Average CPU utilization is ${cpuAvg.toFixed(1)}%, which may impact application performance.`,
                        actionSteps: [
                            "1. Monitor application performance metrics",
                            "2. Consider enabling auto-scaling",
                            `3. Test with ${suggestedType} instance type`,
                            "4. Evaluate if horizontal scaling is more appropriate",
                        ],
                        estimatedImplementationTime: "1 hour",
                    });
                }
            }
        }
        return recommendations;
    }
    /**
     * Detect idle and unused resources
     */
    analyzeIdleResources(inventory) {
        const recommendations = [];
        // Stopped EC2 instances
        for (const instance of inventory.compute) {
            if (instance.state === "stopped") {
                const launchDate = new Date(instance.launchTime);
                const daysStopped = Math.floor((Date.now() - launchDate.getTime()) / (1000 * 60 * 60 * 24));
                const monthlyCost = instance.monthlyEstimatedCost || 0;
                if (daysStopped > 7) {
                    recommendations.push({
                        id: `idle-ec2-${instance.resourceId}`,
                        type: "unused",
                        resourceId: instance.resourceId,
                        resourceName: instance.name,
                        provider: "aws",
                        region: instance.region,
                        service: "EC2",
                        title: "Terminate Stopped EC2 Instance",
                        description: `Instance has been stopped for ${daysStopped} days. Consider terminating if no longer needed.`,
                        currentCost: monthlyCost,
                        projectedCost: 0,
                        savings: monthlyCost,
                        savingsPercentage: 100,
                        impact: daysStopped > 30 ? "high" : "medium",
                        effort: "low",
                        confidence: daysStopped > 30 ? 95 : 80,
                        reason: `Instance stopped for ${daysStopped} days suggests it's no longer in use.`,
                        actionSteps: [
                            "1. Verify instance is no longer needed",
                            "2. Create final snapshot/AMI if required",
                            "3. Document any attached EBS volumes to preserve",
                            "4. Terminate the instance",
                        ],
                        estimatedImplementationTime: "15 minutes",
                    });
                }
            }
        }
        // Unattached EBS volumes
        for (const resource of inventory.storage) {
            if (resource.resourceType === "ebs_volume") {
                const volume = resource;
                if (!volume.attachedTo) {
                    const createDate = new Date(volume.createTime);
                    const daysUnattached = Math.floor((Date.now() - createDate.getTime()) / (1000 * 60 * 60 * 24));
                    const monthlyCost = volume.monthlyEstimatedCost || 0;
                    if (daysUnattached > 30) {
                        recommendations.push({
                            id: `idle-ebs-${volume.resourceId}`,
                            type: "unused",
                            resourceId: volume.resourceId,
                            resourceName: volume.name || volume.resourceId,
                            provider: "aws",
                            region: volume.region,
                            service: "EBS",
                            title: "Delete Unattached EBS Volume",
                            description: `${volume.sizeGb}GB ${volume.volumeType} volume unattached for ${daysUnattached} days`,
                            currentCost: monthlyCost,
                            projectedCost: 0,
                            savings: monthlyCost,
                            savingsPercentage: 100,
                            impact: monthlyCost > 10 ? "medium" : "low",
                            effort: "low",
                            confidence: 99,
                            reason: `Volume has been unattached for ${daysUnattached} days with no snapshots created.`,
                            actionSteps: [
                                "1. Create final snapshot if data needs to be preserved",
                                "2. Verify volume is not needed for disaster recovery",
                                "3. Delete the volume",
                            ],
                            estimatedImplementationTime: "5 minutes",
                        });
                    }
                }
            }
        }
        return recommendations;
    }
    /**
     * Analyze storage for optimization opportunities
     */
    analyzeStorage(storage) {
        const recommendations = [];
        for (const resource of storage) {
            // EBS Volume optimization
            if (resource.resourceType === "ebs_volume") {
                const volume = resource;
                // Recommend gp3 over gp2
                if (volume.volumeType === "gp2") {
                    const currentCost = volume.monthlyEstimatedCost || 0;
                    const gp3Cost = volume.sizeGb * 0.08; // gp3 pricing
                    const savings = currentCost - gp3Cost;
                    if (savings > 0) {
                        recommendations.push({
                            id: `storage-gp3-${volume.resourceId}`,
                            type: "storage-optimization",
                            resourceId: volume.resourceId,
                            resourceName: volume.name || volume.resourceId,
                            provider: "aws",
                            region: volume.region,
                            service: "EBS",
                            title: "Migrate EBS Volume from gp2 to gp3",
                            description: `Migrate ${volume.sizeGb}GB gp2 volume to gp3 for better performance and lower cost`,
                            currentCost,
                            projectedCost: gp3Cost,
                            savings,
                            savingsPercentage: (savings / currentCost) * 100,
                            impact: savings > 5 ? "medium" : "low",
                            effort: "low",
                            confidence: 95,
                            reason: "gp3 volumes offer better performance at lower cost than gp2.",
                            actionSteps: [
                                "1. Create snapshot of current gp2 volume",
                                "2. Modify volume type from gp2 to gp3 (can be done online)",
                                "3. Monitor performance after migration",
                            ],
                            estimatedImplementationTime: "10 minutes",
                        });
                    }
                }
            }
            // S3 bucket optimization
            if (resource.resourceType === "s3_bucket") {
                const bucket = resource;
                // Recommend lifecycle policies for old data
                if (bucket.sizeBytes && bucket.sizeBytes > 1000000000) {
                    // > 1GB
                    const currentCost = 0.023 * (bucket.sizeBytes / (1024 * 1024 * 1024)); // Standard pricing
                    const iaStorageCost = 0.0125 * (bucket.sizeBytes / (1024 * 1024 * 1024)) * 0.7; // 70% to IA
                    const savings = currentCost - iaStorageCost;
                    recommendations.push({
                        id: `s3-lifecycle-${bucket.resourceId}`,
                        type: "storage-optimization",
                        resourceId: bucket.resourceId,
                        resourceName: bucket.name,
                        provider: "aws",
                        region: bucket.region,
                        service: "S3",
                        title: "Implement S3 Lifecycle Policy",
                        description: "Move infrequently accessed data to S3 Intelligent-Tiering or IA storage class",
                        currentCost,
                        projectedCost: iaStorageCost,
                        savings,
                        savingsPercentage: (savings / currentCost) * 100,
                        impact: savings > 20 ? "high" : "medium",
                        effort: "low",
                        confidence: 80,
                        reason: "Large bucket size suggests opportunity for tiered storage optimization.",
                        actionSteps: [
                            "1. Analyze access patterns using S3 Analytics",
                            "2. Create lifecycle policy to transition objects older than 90 days to IA",
                            "3. Consider Intelligent-Tiering for unpredictable access patterns",
                            "4. Monitor cost savings after policy implementation",
                        ],
                        estimatedImplementationTime: "20 minutes",
                    });
                }
            }
        }
        return recommendations;
    }
    /**
     * Analyze database instances for optimization
     */
    analyzeDatabase(databases) {
        const recommendations = [];
        for (const db of databases) {
            // Non-production databases running Multi-AZ
            if (db.multiAZ &&
                (db.tags["Environment"]?.toLowerCase() === "dev" ||
                    db.tags["Environment"]?.toLowerCase() === "test")) {
                const currentCost = db.monthlyEstimatedCost || 0;
                const singleAZCost = currentCost * 0.5; // Rough estimate
                const savings = currentCost - singleAZCost;
                recommendations.push({
                    id: `rds-multiaz-${db.resourceId}`,
                    type: "rightsizing",
                    resourceId: db.resourceId,
                    resourceName: db.name,
                    provider: "aws",
                    region: db.region,
                    service: "RDS",
                    title: "Disable Multi-AZ for Non-Production Database",
                    description: `${db.engine} database in ${db.tags["Environment"]} environment doesn't require Multi-AZ`,
                    currentCost,
                    projectedCost: singleAZCost,
                    savings,
                    savingsPercentage: 50,
                    impact: "high",
                    effort: "medium",
                    confidence: 90,
                    reason: "Multi-AZ is primarily for production high-availability requirements.",
                    actionSteps: [
                        "1. Verify this is a non-production environment",
                        "2. Create snapshot before making changes",
                        "3. Modify DB instance to disable Multi-AZ",
                        "4. Update runbooks to reflect single-AZ configuration",
                    ],
                    estimatedImplementationTime: "30 minutes",
                });
            }
        }
        return recommendations;
    }
    /**
     * Get smaller instance type recommendation
     */
    getSmallerInstanceType(currentType) {
        const downsizeMap = {
            "t3.small": "t3.micro",
            "t3.medium": "t3.small",
            "t3.large": "t3.medium",
            "t3.xlarge": "t3.large",
            "m5.large": "t3.medium",
            "m5.xlarge": "m5.large",
            "m5.2xlarge": "m5.xlarge",
            "m5.4xlarge": "m5.2xlarge",
            "c5.large": "t3.medium",
            "c5.xlarge": "c5.large",
            "c5.2xlarge": "c5.xlarge",
        };
        return downsizeMap[currentType] || null;
    }
    /**
     * Get larger instance type recommendation
     */
    getLargerInstanceType(currentType) {
        const upsizeMap = {
            "t3.micro": "t3.small",
            "t3.small": "t3.medium",
            "t3.medium": "t3.large",
            "t3.large": "t3.xlarge",
            "m5.large": "m5.xlarge",
            "m5.xlarge": "m5.2xlarge",
            "m5.2xlarge": "m5.4xlarge",
        };
        return upsizeMap[currentType] || null;
    }
    /**
     * Estimate monthly instance cost (simplified)
     */
    estimateInstanceCost(instanceType) {
        const pricingMap = {
            "t3.micro": 7.5,
            "t3.small": 15,
            "t3.medium": 30,
            "t3.large": 60,
            "t3.xlarge": 120,
            "m5.large": 70,
            "m5.xlarge": 140,
            "m5.2xlarge": 280,
            "m5.4xlarge": 560,
            "c5.large": 62,
            "c5.xlarge": 124,
            "c5.2xlarge": 248,
        };
        return pricingMap[instanceType] || 50;
    }
}
//# sourceMappingURL=optimization-analyzer.js.map