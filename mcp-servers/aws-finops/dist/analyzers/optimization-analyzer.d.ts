/**
 * AWS Optimization Analyzer
 * Analyzes resources and generates cost optimization recommendations
 */
import type { Recommendation, ResourceInventory } from "../types.js";
export declare class AWSOptimizationAnalyzer {
    /**
     * Analyze all resources and generate recommendations
     */
    analyzeAll(inventory: ResourceInventory): Recommendation[];
    /**
     * Identify right-sizing opportunities for EC2 instances
     */
    private analyzeRightSizing;
    /**
     * Detect idle and unused resources
     */
    private analyzeIdleResources;
    /**
     * Analyze storage for optimization opportunities
     */
    private analyzeStorage;
    /**
     * Analyze database instances for optimization
     */
    private analyzeDatabase;
    /**
     * Get smaller instance type recommendation
     */
    private getSmallerInstanceType;
    /**
     * Get larger instance type recommendation
     */
    private getLargerInstanceType;
    /**
     * Estimate monthly instance cost (simplified)
     */
    private estimateInstanceCost;
}
//# sourceMappingURL=optimization-analyzer.d.ts.map