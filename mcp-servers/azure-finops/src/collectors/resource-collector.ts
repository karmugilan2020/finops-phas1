/**
 * Azure Resource Collector
 *
 * Collects and manages Azure resource inventory using:
 * - Azure Resource Graph API for efficient querying
 * - Specific service APIs for detailed resource information
 */

import { ClientSecretCredential } from '@azure/identity';
import { ResourceGraphClient } from '@azure/arm-resourcegraph';
import { ComputeManagementClient } from '@azure/arm-compute';
import { StorageManagementClient } from '@azure/arm-storage';
import { SqlManagementClient } from '@azure/arm-sql';
import { NetworkManagementClient } from '@azure/arm-network';
import {
  AzureCredentials,
  AzureResource,
  AzureVirtualMachine,
  AzureDisk,
  AzureStorageAccount,
  AzureSqlDatabase,
  AzureResourceInventory
} from '../types.js';

/**
 * Azure Resource Collector
 * Provides comprehensive resource inventory and details
 */
export class AzureResourceCollector {
  private credential: ClientSecretCredential | null = null;
  private subscriptionId: string = '';
  private resourceGraphClient: ResourceGraphClient | null = null;
  private computeClient: ComputeManagementClient | null = null;
  private storageClient: StorageManagementClient | null = null;
  private sqlClient: SqlManagementClient | null = null;
  private networkClient: NetworkManagementClient | null = null;

  /**
   * Initialize Azure clients with credentials
   */
  async initialize(credentials: AzureCredentials): Promise<void> {
    try {
      this.subscriptionId = credentials.subscriptionId;

      // Create credential
      this.credential = new ClientSecretCredential(
        credentials.tenantId,
        credentials.clientId,
        credentials.clientSecret
      );

      // Initialize clients
      this.resourceGraphClient = new ResourceGraphClient(this.credential);
      this.computeClient = new ComputeManagementClient(
        this.credential,
        credentials.subscriptionId
      );
      this.storageClient = new StorageManagementClient(
        this.credential,
        credentials.subscriptionId
      );
      this.sqlClient = new SqlManagementClient(
        this.credential,
        credentials.subscriptionId
      );
      this.networkClient = new NetworkManagementClient(
        this.credential,
        credentials.subscriptionId
      );

      console.log('Azure Resource Collector initialized successfully');
    } catch (error) {
      console.error('Failed to initialize Azure Resource Collector:', error);
      throw new Error(`Resource Collector initialization failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Execute a Resource Graph query
   */
  private async executeResourceGraphQuery(query: string): Promise<any[]> {
    if (!this.resourceGraphClient) {
      throw new Error('Resource Graph client not initialized');
    }

    try {
      const result = await this.resourceGraphClient.resources({
        subscriptions: [this.subscriptionId],
        query: query,
        options: {
          resultFormat: 'objectArray'
        }
      });

      return (result.data as any[]) || [];
    } catch (error) {
      console.error('Resource Graph query failed:', error);
      throw new Error(`Resource Graph query failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Get all resources across all types
   */
  async getAllResources(): Promise<AzureResourceInventory> {
    try {
      const query = `
        Resources
        | where subscriptionId == "${this.subscriptionId}"
        | project id, name, type, location, resourceGroup, subscriptionId,
                  properties, tags, sku, createdTime, changedTime
        | order by name asc
      `;

      const rawResources = await this.executeResourceGraphQuery(query);

      const resources: AzureResource[] = rawResources.map(r => ({
        id: r.id,
        name: r.name,
        type: r.type,
        location: r.location,
        resourceGroup: r.resourceGroup,
        subscriptionId: r.subscriptionId,
        properties: r.properties,
        tags: r.tags,
        sku: r.sku,
        createdTime: r.createdTime,
        changedTime: r.changedTime
      }));

      // Calculate statistics
      const resourcesByType: Record<string, number> = {};
      const resourcesByLocation: Record<string, number> = {};
      const resourcesByState: Record<string, number> = {};

      resources.forEach(resource => {
        // Count by type
        resourcesByType[resource.type] = (resourcesByType[resource.type] || 0) + 1;

        // Count by location
        resourcesByLocation[resource.location] = (resourcesByLocation[resource.location] || 0) + 1;

        // Count by state (if available)
        const state = resource.properties?.provisioningState ||
                     resource.properties?.powerState ||
                     'Unknown';
        resourcesByState[state] = (resourcesByState[state] || 0) + 1;
      });

      return {
        totalResources: resources.length,
        resourcesByType,
        resourcesByLocation,
        resourcesByState,
        resources
      };
    } catch (error) {
      console.error('Failed to get all resources:', error);
      throw new Error(`Failed to get all resources: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Get all Virtual Machines with detailed information
   */
  async getVirtualMachines(): Promise<AzureVirtualMachine[]> {
    if (!this.computeClient) {
      throw new Error('Compute client not initialized');
    }

    try {
      // First, get VMs from Resource Graph for basic info
      const query = `
        Resources
        | where type == "microsoft.compute/virtualmachines"
        | where subscriptionId == "${this.subscriptionId}"
        | extend powerState = tostring(properties.extended.instanceView.powerState.code)
        | extend vmSize = tostring(properties.hardwareProfile.vmSize)
        | extend osType = tostring(properties.storageProfile.osDisk.osType)
        | project id, name, type, location, resourceGroup, subscriptionId,
                  powerState, vmSize, osType, properties, tags, sku
      `;

      const rawVMs = await this.executeResourceGraphQuery(query);
      const vms: AzureVirtualMachine[] = [];

      // Get detailed information for each VM
      for (const vm of rawVMs) {
        try {
          const resourceGroup = vm.resourceGroup;
          const vmName = vm.name;

          // Get instance view for power state
          const instanceView = await this.computeClient.virtualMachines.instanceView(
            resourceGroup,
            vmName
          );

          const powerState = instanceView.statuses?.find(s =>
            s.code?.startsWith('PowerState/')
          )?.code?.replace('PowerState/', '') || 'Unknown';

          // Get network interfaces
          const vmDetail = await this.computeClient.virtualMachines.get(
            resourceGroup,
            vmName
          );

          let privateIpAddress: string | undefined;
          let publicIpAddress: string | undefined;

          // Get IP addresses from network interfaces
          if (vmDetail.networkProfile?.networkInterfaces) {
            for (const nicRef of vmDetail.networkProfile.networkInterfaces) {
              if (nicRef.id && this.networkClient) {
                try {
                  const nicId = nicRef.id;
                  const nicMatch = nicId.match(/resourceGroups\/([^/]+)\/.*\/networkInterfaces\/([^/]+)/);

                  if (nicMatch) {
                    const nicRg = nicMatch[1];
                    const nicName = nicMatch[2];
                    const nic = await this.networkClient.networkInterfaces.get(nicRg, nicName);

                    if (nic.ipConfigurations && nic.ipConfigurations.length > 0) {
                      const ipConfig = nic.ipConfigurations[0];
                      privateIpAddress = ipConfig.privateIPAddress;

                      // Get public IP if exists
                      if (ipConfig.publicIPAddress?.id) {
                        const pipId = ipConfig.publicIPAddress.id;
                        const pipMatch = pipId.match(/resourceGroups\/([^/]+)\/.*\/publicIPAddresses\/([^/]+)/);

                        if (pipMatch) {
                          const pipRg = pipMatch[1];
                          const pipName = pipMatch[2];
                          const pip = await this.networkClient.publicIPAddresses.get(pipRg, pipName);
                          publicIpAddress = pip.ipAddress;
                        }
                      }
                    }
                  }
                } catch (nicError) {
                  console.warn(`Failed to get network interface details: ${nicError}`);
                }
              }
            }
          }

          // Build storage profile
          const storageProfile = vmDetail.storageProfile ? {
            osDisk: {
              osType: vmDetail.storageProfile.osDisk?.osType || 'Unknown',
              diskSizeGB: vmDetail.storageProfile.osDisk?.diskSizeGB || 0,
              managedDisk: vmDetail.storageProfile.osDisk?.managedDisk ? {
                storageAccountType: vmDetail.storageProfile.osDisk.managedDisk.storageAccountType || 'Unknown'
              } : undefined
            },
            dataDisks: vmDetail.storageProfile.dataDisks?.map(disk => ({
              diskSizeGB: disk.diskSizeGB || 0,
              managedDisk: disk.managedDisk ? {
                storageAccountType: disk.managedDisk.storageAccountType || 'Unknown'
              } : undefined
            }))
          } : undefined;

          const azureVM: AzureVirtualMachine = {
            id: vm.id,
            name: vm.name,
            type: vm.type,
            location: vm.location,
            resourceGroup: vm.resourceGroup,
            subscriptionId: vm.subscriptionId,
            tags: vm.tags,
            sku: vm.sku,
            vmSize: vm.vmSize || vmDetail.hardwareProfile?.vmSize || 'Unknown',
            osType: vm.osType || vmDetail.storageProfile?.osDisk?.osType || 'Unknown',
            powerState: powerState,
            privateIpAddress,
            publicIpAddress,
            storageProfile,
            properties: vm.properties
          };

          vms.push(azureVM);
        } catch (vmError) {
          console.warn(`Failed to get details for VM ${vm.name}:`, vmError);

          // Add VM with basic info
          vms.push({
            id: vm.id,
            name: vm.name,
            type: vm.type,
            location: vm.location,
            resourceGroup: vm.resourceGroup,
            subscriptionId: vm.subscriptionId,
            tags: vm.tags,
            sku: vm.sku,
            vmSize: vm.vmSize || 'Unknown',
            osType: vm.osType || 'Unknown',
            powerState: vm.powerState?.replace('PowerState/', '') || 'Unknown',
            properties: vm.properties
          });
        }
      }

      return vms;
    } catch (error) {
      console.error('Failed to get virtual machines:', error);
      throw new Error(`Failed to get virtual machines: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Get all Managed Disks
   */
  async getDisks(): Promise<AzureDisk[]> {
    if (!this.computeClient) {
      throw new Error('Compute client not initialized');
    }

    try {
      const query = `
        Resources
        | where type == "microsoft.compute/disks"
        | where subscriptionId == "${this.subscriptionId}"
        | extend diskSizeGB = tostring(properties.diskSizeGB)
        | extend diskState = tostring(properties.diskState)
        | extend diskIOPSReadWrite = tostring(properties.diskIOPSReadWrite)
        | extend diskMBpsReadWrite = tostring(properties.diskMBpsReadWrite)
        | extend managedBy = tostring(managedBy)
        | project id, name, type, location, resourceGroup, subscriptionId,
                  diskSizeGB, diskState, diskIOPSReadWrite, diskMBpsReadWrite,
                  managedBy, properties, tags, sku
      `;

      const rawDisks = await this.executeResourceGraphQuery(query);

      const disks: AzureDisk[] = rawDisks.map(disk => ({
        id: disk.id,
        name: disk.name,
        type: disk.type,
        location: disk.location,
        resourceGroup: disk.resourceGroup,
        subscriptionId: disk.subscriptionId,
        diskSizeGB: parseInt(disk.diskSizeGB) || 0,
        diskState: disk.diskState || 'Unknown',
        diskIOPSReadWrite: disk.diskIOPSReadWrite ? parseInt(disk.diskIOPSReadWrite) : undefined,
        diskMBpsReadWrite: disk.diskMBpsReadWrite ? parseInt(disk.diskMBpsReadWrite) : undefined,
        managedBy: disk.managedBy,
        encryption: disk.properties?.encryption ? {
          type: disk.properties.encryption.type || 'Unknown'
        } : undefined,
        properties: disk.properties,
        tags: disk.tags,
        sku: disk.sku
      }));

      return disks;
    } catch (error) {
      console.error('Failed to get disks:', error);
      throw new Error(`Failed to get disks: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Get all Storage Accounts
   */
  async getStorageAccounts(): Promise<AzureStorageAccount[]> {
    if (!this.storageClient) {
      throw new Error('Storage client not initialized');
    }

    try {
      const query = `
        Resources
        | where type == "microsoft.storage/storageaccounts"
        | where subscriptionId == "${this.subscriptionId}"
        | extend kind = tostring(kind)
        | extend accessTier = tostring(properties.accessTier)
        | extend primaryLocation = tostring(properties.primaryLocation)
        | extend secondaryLocation = tostring(properties.secondaryLocation)
        | extend provisioningState = tostring(properties.provisioningState)
        | project id, name, type, location, resourceGroup, subscriptionId,
                  kind, accessTier, primaryLocation, secondaryLocation,
                  provisioningState, properties, tags, sku
      `;

      const rawAccounts = await this.executeResourceGraphQuery(query);

      const storageAccounts: AzureStorageAccount[] = rawAccounts.map(account => ({
        id: account.id,
        name: account.name,
        type: account.type,
        location: account.location,
        resourceGroup: account.resourceGroup,
        subscriptionId: account.subscriptionId,
        kind: account.kind || 'Unknown',
        accessTier: account.accessTier,
        primaryLocation: account.primaryLocation || account.location,
        secondaryLocation: account.secondaryLocation,
        provisioningState: account.provisioningState || 'Unknown',
        encryption: account.properties?.encryption ? {
          services: {
            blob: account.properties.encryption.services?.blob ? {
              enabled: account.properties.encryption.services.blob.enabled || false
            } : undefined,
            file: account.properties.encryption.services?.file ? {
              enabled: account.properties.encryption.services.file.enabled || false
            } : undefined
          }
        } : undefined,
        properties: account.properties,
        tags: account.tags,
        sku: account.sku
      }));

      return storageAccounts;
    } catch (error) {
      console.error('Failed to get storage accounts:', error);
      throw new Error(`Failed to get storage accounts: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Get all SQL Databases
   */
  async getSqlDatabases(): Promise<AzureSqlDatabase[]> {
    if (!this.sqlClient) {
      throw new Error('SQL client not initialized');
    }

    try {
      // First get SQL servers
      const serversQuery = `
        Resources
        | where type == "microsoft.sql/servers"
        | where subscriptionId == "${this.subscriptionId}"
        | project id, name, resourceGroup
      `;

      const sqlServers = await this.executeResourceGraphQuery(serversQuery);
      const databases: AzureSqlDatabase[] = [];

      // For each server, get databases
      for (const server of sqlServers) {
        try {
          const dbList = await this.sqlClient.databases.listByServer(
            server.resourceGroup,
            server.name
          );

          for await (const db of dbList) {
            // Skip master database
            if (db.name === 'master') {
              continue;
            }

            const database: AzureSqlDatabase = {
              id: db.id || '',
              name: db.name || 'Unknown',
              type: 'microsoft.sql/servers/databases',
              location: db.location || server.location || 'Unknown',
              resourceGroup: server.resourceGroup,
              subscriptionId: this.subscriptionId,
              databaseId: db.databaseId || '',
              edition: db.currentServiceObjectiveName || 'Unknown',
              serviceLevelObjective: db.requestedServiceObjectiveName || db.currentServiceObjectiveName || 'Unknown',
              maxSizeBytes: db.maxSizeBytes ? parseInt(db.maxSizeBytes.toString()) : 0,
              status: db.status || 'Unknown',
              tags: db.tags,
              sku: db.sku ? {
                name: db.sku.name,
                tier: db.sku.tier
              } : undefined,
              properties: {
                collation: db.collation,
                creationDate: db.creationDate,
                earliestRestoreDate: db.earliestRestoreDate,
                readScale: db.readScale,
                zoneRedundant: db.zoneRedundant
              }
            };

            databases.push(database);
          }
        } catch (dbError) {
          console.warn(`Failed to get databases for server ${server.name}:`, dbError);
        }
      }

      return databases;
    } catch (error) {
      console.error('Failed to get SQL databases:', error);
      throw new Error(`Failed to get SQL databases: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Get all Network Resources (VNets, Public IPs, Load Balancers)
   */
  async getNetworkResources(): Promise<{
    virtualNetworks: AzureResource[];
    publicIpAddresses: AzureResource[];
    loadBalancers: AzureResource[];
    networkInterfaces: AzureResource[];
  }> {
    try {
      // Virtual Networks
      const vnetsQuery = `
        Resources
        | where type == "microsoft.network/virtualnetworks"
        | where subscriptionId == "${this.subscriptionId}"
        | extend addressSpace = tostring(properties.addressSpace.addressPrefixes)
        | extend subnets = tostring(properties.subnets)
        | project id, name, type, location, resourceGroup, subscriptionId,
                  addressSpace, subnets, properties, tags
      `;

      const rawVnets = await this.executeResourceGraphQuery(vnetsQuery);
      const virtualNetworks: AzureResource[] = rawVnets.map(vnet => ({
        id: vnet.id,
        name: vnet.name,
        type: vnet.type,
        location: vnet.location,
        resourceGroup: vnet.resourceGroup,
        subscriptionId: vnet.subscriptionId,
        properties: vnet.properties,
        tags: vnet.tags
      }));

      // Public IP Addresses
      const pipsQuery = `
        Resources
        | where type == "microsoft.network/publicipaddresses"
        | where subscriptionId == "${this.subscriptionId}"
        | extend ipAddress = tostring(properties.ipAddress)
        | extend allocationMethod = tostring(properties.publicIPAllocationMethod)
        | extend ipVersion = tostring(properties.publicIPAddressVersion)
        | project id, name, type, location, resourceGroup, subscriptionId,
                  ipAddress, allocationMethod, ipVersion, properties, tags, sku
      `;

      const rawPips = await this.executeResourceGraphQuery(pipsQuery);
      const publicIpAddresses: AzureResource[] = rawPips.map(pip => ({
        id: pip.id,
        name: pip.name,
        type: pip.type,
        location: pip.location,
        resourceGroup: pip.resourceGroup,
        subscriptionId: pip.subscriptionId,
        properties: pip.properties,
        tags: pip.tags,
        sku: pip.sku
      }));

      // Load Balancers
      const lbsQuery = `
        Resources
        | where type == "microsoft.network/loadbalancers"
        | where subscriptionId == "${this.subscriptionId}"
        | extend frontendIpConfigurations = tostring(properties.frontendIPConfigurations)
        | extend backendAddressPools = tostring(properties.backendAddressPools)
        | project id, name, type, location, resourceGroup, subscriptionId,
                  frontendIpConfigurations, backendAddressPools, properties, tags, sku
      `;

      const rawLbs = await this.executeResourceGraphQuery(lbsQuery);
      const loadBalancers: AzureResource[] = rawLbs.map(lb => ({
        id: lb.id,
        name: lb.name,
        type: lb.type,
        location: lb.location,
        resourceGroup: lb.resourceGroup,
        subscriptionId: lb.subscriptionId,
        properties: lb.properties,
        tags: lb.tags,
        sku: lb.sku
      }));

      // Network Interfaces
      const nicsQuery = `
        Resources
        | where type == "microsoft.network/networkinterfaces"
        | where subscriptionId == "${this.subscriptionId}"
        | extend privateIpAddress = tostring(properties.ipConfigurations[0].properties.privateIPAddress)
        | extend enableIPForwarding = tostring(properties.enableIPForwarding)
        | project id, name, type, location, resourceGroup, subscriptionId,
                  privateIpAddress, enableIPForwarding, properties, tags
      `;

      const rawNics = await this.executeResourceGraphQuery(nicsQuery);
      const networkInterfaces: AzureResource[] = rawNics.map(nic => ({
        id: nic.id,
        name: nic.name,
        type: nic.type,
        location: nic.location,
        resourceGroup: nic.resourceGroup,
        subscriptionId: nic.subscriptionId,
        properties: nic.properties,
        tags: nic.tags
      }));

      return {
        virtualNetworks,
        publicIpAddresses,
        loadBalancers,
        networkInterfaces
      };
    } catch (error) {
      console.error('Failed to get network resources:', error);
      throw new Error(`Failed to get network resources: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Get resources by type
   */
  async getResourcesByType(resourceType: string): Promise<AzureResource[]> {
    try {
      const query = `
        Resources
        | where type == "${resourceType.toLowerCase()}"
        | where subscriptionId == "${this.subscriptionId}"
        | project id, name, type, location, resourceGroup, subscriptionId,
                  properties, tags, sku, createdTime, changedTime
      `;

      const rawResources = await this.executeResourceGraphQuery(query);

      return rawResources.map(r => ({
        id: r.id,
        name: r.name,
        type: r.type,
        location: r.location,
        resourceGroup: r.resourceGroup,
        subscriptionId: r.subscriptionId,
        properties: r.properties,
        tags: r.tags,
        sku: r.sku,
        createdTime: r.createdTime,
        changedTime: r.changedTime
      }));
    } catch (error) {
      console.error(`Failed to get resources of type ${resourceType}:`, error);
      throw new Error(`Failed to get resources of type ${resourceType}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Get resources by resource group
   */
  async getResourcesByResourceGroup(resourceGroupName: string): Promise<AzureResource[]> {
    try {
      const query = `
        Resources
        | where resourceGroup == "${resourceGroupName}"
        | where subscriptionId == "${this.subscriptionId}"
        | project id, name, type, location, resourceGroup, subscriptionId,
                  properties, tags, sku, createdTime, changedTime
        | order by type asc
      `;

      const rawResources = await this.executeResourceGraphQuery(query);

      return rawResources.map(r => ({
        id: r.id,
        name: r.name,
        type: r.type,
        location: r.location,
        resourceGroup: r.resourceGroup,
        subscriptionId: r.subscriptionId,
        properties: r.properties,
        tags: r.tags,
        sku: r.sku,
        createdTime: r.createdTime,
        changedTime: r.changedTime
      }));
    } catch (error) {
      console.error(`Failed to get resources for resource group ${resourceGroupName}:`, error);
      throw new Error(`Failed to get resources for resource group ${resourceGroupName}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Get resources by location
   */
  async getResourcesByLocation(location: string): Promise<AzureResource[]> {
    try {
      const query = `
        Resources
        | where location == "${location.toLowerCase()}"
        | where subscriptionId == "${this.subscriptionId}"
        | project id, name, type, location, resourceGroup, subscriptionId,
                  properties, tags, sku, createdTime, changedTime
        | order by resourceGroup asc
      `;

      const rawResources = await this.executeResourceGraphQuery(query);

      return rawResources.map(r => ({
        id: r.id,
        name: r.name,
        type: r.type,
        location: r.location,
        resourceGroup: r.resourceGroup,
        subscriptionId: r.subscriptionId,
        properties: r.properties,
        tags: r.tags,
        sku: r.sku,
        createdTime: r.createdTime,
        changedTime: r.changedTime
      }));
    } catch (error) {
      console.error(`Failed to get resources for location ${location}:`, error);
      throw new Error(`Failed to get resources for location ${location}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Search resources by tag
   */
  async getResourcesByTag(tagKey: string, tagValue?: string): Promise<AzureResource[]> {
    try {
      const tagCondition = tagValue
        ? `| where tags["${tagKey}"] == "${tagValue}"`
        : `| where isnotempty(tags["${tagKey}"])`;

      const query = `
        Resources
        | where subscriptionId == "${this.subscriptionId}"
        ${tagCondition}
        | project id, name, type, location, resourceGroup, subscriptionId,
                  properties, tags, sku, createdTime, changedTime
        | order by name asc
      `;

      const rawResources = await this.executeResourceGraphQuery(query);

      return rawResources.map(r => ({
        id: r.id,
        name: r.name,
        type: r.type,
        location: r.location,
        resourceGroup: r.resourceGroup,
        subscriptionId: r.subscriptionId,
        properties: r.properties,
        tags: r.tags,
        sku: r.sku,
        createdTime: r.createdTime,
        changedTime: r.changedTime
      }));
    } catch (error) {
      console.error(`Failed to get resources by tag ${tagKey}:`, error);
      throw new Error(`Failed to get resources by tag ${tagKey}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
}

export default AzureResourceCollector;
