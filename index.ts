import * as pulumi from "@pulumi/pulumi";
import * as aws from "@pulumi/aws";

const config = new pulumi.Config();
const name = config.get("name") ?? "world";

const ami = aws.ec2.getAmi({
    owners: ["amazon"],
    mostRecent: true,
    filters: [{ name: "name", values: ["al2023-ami-2023.*-x86_64"] }],
});

const sg = new aws.ec2.SecurityGroup("megan-sg", {
    ingress: [{ protocol: "tcp", fromPort: 80, toPort: 80, cidrBlocks: ["0.0.0.0/0"] }],
    egress: [{ protocol: "-1", fromPort: 0, toPort: 0, cidrBlocks: ["0.0.0.0/0"] }],
});

const server = new aws.ec2.Instance("megan-server", {
    ami: ami.then(a => a.id),
    instanceType: "t3.micro",
    vpcSecurityGroupIds: [sg.id],
    userData: `#!/bin/bash
dnf install -y nginx
echo 'hello, ${name}' > /usr/share/nginx/html/index.html
systemctl enable --now nginx`,
    userDataReplaceOnChange: true,
    tags: { Name: "hello-world-web" },
});

export const publicIp = server.publicIp;
export const url = pulumi.interpolate`http://${server.publicDns}`;
